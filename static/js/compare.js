$(function () {
    let compareMoreLimitTimer = null;
    let compareLessLimitTimer = null;
    $(document).on("change",".compare-check-box", function () {
        let part_number = $(this).data("partNumber");
        let pid = $(this).val();
        if (part_number === '' || pid === '') {
            return;
        }
        if ($(this).is(':checked')) {
            if ($('.compare-option').length >= 5) {
                $(this).prop('checked',false);
                $("#compare-more-limit-alert").show();
                if (compareMoreLimitTimer) {
                    clearTimeout(compareMoreLimitTimer);
                }
                // 3 秒后自动关闭（如果期间没有进入提示框）
                compareMoreLimitTimer = setTimeout(function () {
                    $("#compare-more-limit-alert").hide();
                    compareMoreLimitTimer = null;
                }, 3000);
                return;
            }
            let html = '<div class="compare-option" id="'+pid+'">\n' +
                '        <span class="compare-option-text">'+part_number+'</span>\n' +
                '        <span class="compare-option-close-btn">&times;</span>\n' +
                '    </div>'
            $("#compare-box").parent('.fiter-result-every').append(html);
            addCompareStorage(pid,part_number);
        } else {
            $("#compare-box").parent('.fiter-result-every').find("#"+pid).remove();
            removeCompareStorage(pid);
        }
    })
    //关闭对比项
    $(document).on("click", ".compare-option-close-btn", function () {
        let pid = $(this).parent().attr("id");
        $(".delail_list").find("input[value='"+pid+"']").prop("checked", false);
        $(this).parent().remove();
        removeCompareStorage(pid);
    });
    //关闭数量大于5个提示款
    $(document).on('click', '#compare-more-limit-close', function () {
        $("#compare-more-limit-alert").hide();
        if (compareMoreLimitTimer) {
            clearTimeout(compareMoreLimitTimer);
            compareMoreLimitTimer = null;
        }
    })
    // 鼠标移入提示框：取消自动关闭
    $(document).on('mouseenter', "#compare-more-limit-alert", function () {
        if (compareMoreLimitTimer) {
            clearTimeout(compareMoreLimitTimer);
            compareMoreLimitTimer = null;
        }
    });
    // 鼠标移出提示框：立即关闭
    $(document).on('mouseleave', "#compare-more-limit-alert", function () {
        $(this).hide();
    });
    //点击对比按钮
    $(document).on('click', '#compare-box', function () {
        if ($(".compare-option").length < 2) {
            $("#compare-less-limit-alert").show();
            if (compareLessLimitTimer) {
                clearTimeout(compareLessLimitTimer);
            }
            // 3 秒后自动关闭（如果期间没有进入提示框）
            compareLessLimitTimer = setTimeout(function () {
                $("#compare-less-limit-alert").hide();
                compareLessLimitTimer = null;
            }, 3000);
            return;
        } else if ($(".compare-option").length > 5) {
            $("#compare-more-limit-alert").show();
            if (compareMoreLimitTimer) {
                clearTimeout(compareMoreLimitTimer);
            }
            compareMoreLimitTimer = setTimeout(function () {
                $("#compare-more-limit-alert").hide();
                compareMoreLimitTimer = null;
            }, 3000);
            return;
        }

        // 获取所有对比项的id
        let ids = [];
        $(".compare-option").each(function() {
            ids.push($(this).attr("id"));
        });

        // 加密参数（使用 Base64 编码）
        let idsStr = ids.join(",");
        let encryptedIds = btoa(idsStr); // Base64 加密
        //记录数据
        let event = "click_compare";
        let event_label = "click_compare_lable";
        var convData = {
            'event': event,
            'event_label': event_label,
            'lily_session_id': Cookie.get('__sessionId'),
            "lily_track_id": Cookie.get('__trackId'),
            'dimension5': lily_conf.ip,
            'dimension5_country': lily_conf.country,
            'pids': idsStr
        };
        const abCookies = document.cookie.match(/ab_test_[^=]+=[^;]+/g) || [];
        abCookies.forEach(function(cookie) {
            const [key, value] = cookie.split('=');
            if (value) {
                let testName = key.replace('ab_test_', '');
                convData[testName] = value;
            }
        });
        reportToSls(convData);
        // 跳转到对比页面
        let baseUrl = window.location.origin + window.location.pathname;
        location.href = baseUrl + '?compare=' + encodeURIComponent(encryptedIds);
    })
    //关闭数量小于2个提示款
    $(document).on('click', '#compare-less-limit-close', function () {
        $("#compare-less-limit-alert").hide();
        if (compareLessLimitTimer) {
            clearTimeout(compareLessLimitTimer);
            compareLessLimitTimer = null;
        }
    })
    // 鼠标移入数量过少提示框：取消自动关闭
    $(document).on('mouseenter', "#compare-less-limit-alert", function () {
        if (compareLessLimitTimer) {
            clearTimeout(compareLessLimitTimer);
            compareLessLimitTimer = null;
        }
    });
    // 鼠标移出数量过少提示框：立即关闭
    $(document).on('mouseleave', "#compare-less-limit-alert", function () {
        $(this).hide();
    });

    //若url中不带page参数，则视为第一次进入页面，清除localStorage中的对比数据
    function getCompareDataKey() {
        let pathname = window.location.pathname;
        let segments = pathname.split('/').filter(Boolean); // 过滤空字符串
        let lastSegment = segments.length > 0 ? segments[segments.length - 1] : 'default';
        return lastSegment + '_compareData';
    }
    function addCompareStorage(pid, part_number) {
        updateCompareButtonState();
        let compareData = localStorage.getItem(getCompareDataKey());
        let compareArray = compareData ? JSON.parse(compareData) : [];
        //避免重复添加
        if (!compareArray.some(item => item.pid === pid)) {
            compareArray.push({pid: pid, part_number: part_number});
            localStorage.setItem(getCompareDataKey(), JSON.stringify(compareArray));
        }
    }
    function removeCompareStorage(pid) {
        updateCompareButtonState();
        let compareData = localStorage.getItem(getCompareDataKey());
        if (compareData) {
            let compareArray = JSON.parse(compareData);
            compareArray = compareArray.filter(item => item.pid !== pid);
            if (compareArray.length > 0) {
                localStorage.setItem(getCompareDataKey(), JSON.stringify(compareArray));
            } else {
                localStorage.removeItem(getCompareDataKey());
            }
        }
    }
    //恢复对比数据
    function recoverCompareData() {
        let compareData = localStorage.getItem(getCompareDataKey());
        if (compareData) {
            try {
                let compareArray = JSON.parse(compareData);
                compareArray.forEach(function (item) {
                    // 检查是否已存在该对比项，避免重复添加
                    if ($('#' + item.pid).length > 0) {
                        // 已存在，从缓存中删除该数据
                        //removeCompareStorage(item.pid);
                        return;
                    }
                    //恢复对比项的选中状态
                    $(".compare-check-box[value='" + item.pid + "']").prop("checked", true);
                    //恢复对比项的显示
                    let html = '<div class="compare-option" id="' + item.pid + '">\n' +
                        '        <span class="compare-option-text">' + item.part_number + '</span>\n' +
                        '        <span class="compare-option-close-btn">&times;</span>\n' +
                        '    </div>';
                    $("#compare-box").parent('.fiter-result-every').append(html);
                });
            } catch (e) {
                console.log("Failed to parse compare data from localStorage:", e);
            }
        }
    }
    //没有分页参数，没有筛选时视为第一次进入页面，删除对比想
    if (!window.location.search.includes("page=") && !window.location.search.includes("pageSize=") && $('.fiter-result-every').children('div:not(.compare-option)').length === 0) {
        localStorage.removeItem(getCompareDataKey());
    } else {
        //如果url中带有page参数，说明是分页请求，尝试从localStorage中恢复对比数据
        recoverCompareData();
        updateCompareButtonState();
    }

    // 监听 #clear-all-btn 元素出现时，恢复对比数据（支持多次触发）
    observeElement('#clear-all-btn', function() {
        recoverCompareData();
        updateCompareButtonState();
    });

    /**
     * 持续监听元素出现的函数（每次出现都会触发）
     * @param {string} selector - CSS选择器
     * @param {function} callback - 元素出现后的回调函数
     */
    function observeElement(selector, callback) {
        // 如果元素已存在，先执行一次回调
        if (document.querySelector(selector)) {
            callback();
        }

        let lastElement = document.querySelector(selector);

        let observer = new MutationObserver(function() {
            let currentElement = document.querySelector(selector);

            // 元素实例发生变化（从无到有，或被替换为新元素）
            if (currentElement && currentElement !== lastElement) {
                callback();
            }

            lastElement = currentElement;
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true
        });
    }
    //按钮以及复选框置灰
    function updateCompareButtonState() {
        let count = $(".compare-option").length;
        if (count < 2 || count > 5) {
            $("#compare-box").attr("disabled", true).removeClass('compare-tools-disabled').addClass('compare-tools-disabled');
        } else {
            $("#compare-box").attr("disabled",false).removeClass('compare-tools-disabled');
        }
        if (count >= 5) {
            $(".compare-check-box:not(:checked)").attr("disabled", true);
        } else {
            $(".compare-check-box").attr("disabled", false);
        }
    }
    //复选框不可选时鼠标悬浮
    $(document).on('mouseenter', '.compare-check-box:disabled', function () {
        $("#compare-more-limit-alert").show();
        if (compareMoreLimitTimer) {
            clearTimeout(compareMoreLimitTimer);
        }
        compareMoreLimitTimer = setTimeout(function () {
            $("#compare-more-limit-alert").hide();
            compareMoreLimitTimer = null;
        }, 3000);
    })
})
