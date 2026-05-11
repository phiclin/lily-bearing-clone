var have_result_list=0;

function clear_list_es_search(){
    $('#list_es_search').val('');
    $('#search-list-ealstic-left-list').css('display','none');
    $('#clear_list_es_search').css('display','none');
}

/*预览*/
function delayedSearseList(){
    var partNumber = $.trim($('#list_es_search').val());
    var crumb_item = $.trim($('.breadcrumb-item.active').attr('current-category')).split(":");
    var type =  crumb_item[0]
    var category = crumb_item[1];
    
    // 创建一个 URL 对象
    var urlObj = new URL(window.location.href);
    // 获取查询参数
    var params = new URLSearchParams(urlObj.search);

    // 如果 URL 中包含 `p` 参数，则先删除它
    if (params.has('partNumber')) {
        prePart = params.get('partNumber')
        partNumber = prePart +'->'+ partNumber
        params.delete('partNumber');
    }
    // 添加新的 `p` 参数
    params.set('partNumber', partNumber);
    // 更新 URL 的查询字符串
    const query = Object.fromEntries(params.entries());

    if(type == "bnd"){
        var url = SERVERDomain + "/open-api/searcher/authorized/suggestions/get_brand_sku_search";
        var data = {
                page: 0,
                size: 20,
                query: query,
                brand: category,
            }
    }else if(type == "c"){
        var url = SERVERDomain + "/open-api/searcher/authorized/suggestions/get_sku_search";
        var data = {
                page: 0,
                size: 20,
                query: query,
                category: category,
            }
    }

    $('#clear_list_es_search').css('display','block');
    $('#search-list-ealstic-left-list').css('display','block');
    $('#search-list-ealstic-left-list').html('<div style="height:40px;border-bottom: 1px solid #efefef;border-left: 1px solid #efefef;border-right: 1px solid #efefef;text-align:center"><div style="margin: auto;;height:30px;width: 30px;aspect-ratio: 1;border-radius: 50%;animation: spin 1s infinite linear;-webkit-mask: radial-gradient(farthest-side,#0000 calc(100% - 5px),#5C5C5C 0);background: radial-gradient(farthest-side,#fff 94%,#0000) top/4px 1px no-repeat,conic-gradient(#0000 30%,#5C5C5C);"></div></div>');

    if(partNumber.length>=1 && partNumber.length<50){
        $.ajax({
            url: url,    // 请求的 URL
            contentType: 'application/json', 
            type: 'POST', 
            async: true, // 设置为异步   
            data: JSON.stringify(data),
            success: function(response) {
                data = response.data
                var left_ul_sear='';
                var leftp = new Array();
                if(data===null || data.length==0){
                    have_result_list=0;
                    $('#search-list-ealstic-left-list').html($(".relevant-results-notfound").prop('outerHTML'));
                    $('#search-list-ealstic-left-list > .relevant-results-notfound').css('display', 'block');
                    $('.layui-loading').removeClass('hide-loading').addClass('hide-loading');
                }else{
                    for (var i = 0; i < data.length; i++) {
                        var a = leftp.indexOf(data[i]['partNumber'])
                        if(a <= -1){left_ul_sear += "<a href='"+lang_uri+"/products/"+data[i]['pid']+"/' >"+data[i]['partNumber']+"</a>";}
                        leftp[i]=data[i]['partNumber'];
                    }

                    have_result_list=1;
                    $('#search-list-ealstic-left-list').html(left_ul_sear);
                    $('.layui-loading').removeClass('hide-loading').addClass('hide-loading');
                }
            },
            error: function(xhr, status, error) {
                have_result_list=0;
                $('.layui-loading').removeClass('hide-loading').addClass('hide-loading');
                $('#search-list-ealstic-left-list').html($(".relevant-results-notfound").prop('outerHTML'));
                $('#search-list-ealstic-left-list > .relevant-results-notfound').css('display', 'block');
            }
        });
    }else{
        have_result_list=0;
        $('.layui-loading').removeClass('hide-loading').addClass('hide-loading');
        $('#search-list-ealstic-left-list').html($(".relevant-results-notfound").prop('outerHTML'));
        $('#search-list-ealstic-left-list > .relevant-results-notfound').css('display', 'block');
    }
}

// 防抖函数
function debounce(func, delay) {
    let timer;
    return function (...args) {
        clearTimeout(timer); // 清除之前的定时器
        timer = setTimeout(() => func.apply(this, args), delay); // 设置新的定时器
    };
}

// 修改键盘事件监听
$(document).ready(function () {
    var debouncedSuggestion = debounce(function () {
        delayedSearseList();
    }, 1000);

    $(document).on("keyup", "#search-list-ealstic input", function (e) {
        if (e.keyCode === 13) {
            sear_part_search_list();
        } else {
            debouncedSuggestion();
        }
    });
});


/*点击搜索或回车搜索 —— 直接跳转，由服务端返回搜索结果或无结果页面*/
function sear_part_search_list(){
    layui.use('layer', function(){
        var layer = layui.layer;
        var partNumber = $.trim($('#list_es_search').val());
        if(partNumber==''){
            layer.msg($(".relevant-results-notpart").text());
            return false;
        }

        $('.layui-loading').removeClass('hide-loading');

        var url = window.location.href;
        var urlObj = new URL(url);
        var params = new URLSearchParams(urlObj.search);

        if (params.has('partNumber')) {
            prePart = params.get('partNumber')
            partNumber = prePart +'->'+ partNumber
            params.delete('partNumber');
        }
        if (params.has('page')) {
            params.delete('page');
        }
        params.set('partNumber', partNumber);
        urlObj.search = params.toString();
        var urlObjstr=urlObj.toString();
        var newStr = urlObjstr.replace(/%3D/gi, "=");

        window.location.href = newStr;
    })
}