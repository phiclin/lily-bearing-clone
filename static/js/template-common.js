// 左侧筛选提示搜索
function selinput_zi(k) {
    let zhi=$('input[name="'+k+'"]').val();
    if(zhi != ''){
		zhi = zhi.toUpperCase();
		$(`.${k}body-left-div`).hide().filter(function(index){
		let text = $(`.${k}body-left-zhi`, this).text();
		text = text.replace(/\s*\([^)]*\)/g, '');
		return text.toUpperCase().includes(zhi);
		}).show();
    }else{
      	$("."+k+"body-left-div").show();
    }
}

// hubspot - upload 验证文件类型和大小
function validateFile(file) {
	const maxSize = 2 * 1024 * 1024;  // 2MB
	const allowedTypes = [
		'image/gif', 'image/jpeg', 'image/jpg', 'image/png',
		'application/pdf', 'text/plain',
		'application/msword', 'application/vnd.ms-excel',
		'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
		'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
	];  // 允许的文件类型

	if (file.size > maxSize) {
		return false;  // 文件超过2MB
	}
	if (!allowedTypes.includes(file.type)) {
		return false;  // 文件类型不是 PDF
	}
	return true;  // 文件通过验证
}

// hubspot - upload：每个文件创建一个独立 input + 展示项
function addFile(file) {
	// 1. 创建隐藏的 input（jQuery 方式）
	const $realInput = $('<input>', {
		type: 'file',
		name: 'file_attachments',
		css: { display: 'none' }
	});

	// 用 DataTransfer 设置文件（注意：只有现代浏览器支持）
	const dt = new DataTransfer();
	dt.items.add(file);
	$realInput[0].files = dt.files; // 必须用原生 DOM 设置 files

	// 2. 创建 UI 文件项
	const $wrapper = $(`<li class="file-item"></li>`);
	const $info = $(`<div class="file-info">
						<div class="file-name">${file.name}</div>
						<div class="file-size">${(file.size / 1024 / 1024).toFixed(2)} MB</div>
					</div>`);
	const $delBtn = $('<div>', {
		class: 'file-delete',
		click: function () {
			$wrapper.remove();
		}
	});

	// 3. 插入 DOM
	$wrapper.append($info, $delBtn, $realInput);
	$('#fileList').append($wrapper);      // 假设你 fileList 是这个 ID
}

$(document).ready(function(){

	// 模版一锚点定位
	$('body').on('scroll', function () {
		const baseTitle = $(".layui-tab-title");
		if (!baseTitle.length){
			return ;
		}
		var baseTop = baseTitle.offset().top;
		baseTitle.children('.layui-this').removeClass()
		if ($(this).scrollTop() <= baseTop*2.2) {
			$("ul.layui-tab-title li").eq(0).attr("class", "layui-this");
		}else{
			$(".anchor-section").each(function(){
				var id = $(this).attr("id");
				var offsetTop = $(this).offset().top
				var bottom = offsetTop + $(this).outerHeight();

				var lastId = $(".anchor-section").last().attr("id");
				if(id == lastId){
					bottom += $("#catalogue_content").outerHeight();
				}


				if(offsetTop<baseTop*2.2 && bottom>baseTop*2.2){
					$("[href='#" +id+ "']").parent().attr("class", "layui-this")
				}
			})
		}

		$("ul.layui-tab-title li").eq(0).click(function(){
			$('html, body').scrollTop(0);
		})
	});

	//表头相关
	//动态设置表头换行的max-width
	// 用DOM元素测量文本宽度，确保使用实际渲染字体
	function measureTextWidth(text, fontWeight) {
		var span = document.createElement('span');
		span.style.cssText = 'font-weight:' + fontWeight + ';font-size:13px;font-family:Manrope,sans-serif;white-space:nowrap;position:absolute;visibility:hidden;';
		span.textContent = text;
		document.body.appendChild(span);
		var w = span.getBoundingClientRect().width;
		document.body.removeChild(span);
		return w;
	}
	function setHeaderMaxWidth() {
		var shortRef = measureTextWidth('For Load Direction', '700');
		var longRef = measureTextWidth('Tapered Adapter Sleeve Locking', '700');

		$('.zhuti').each(function () {
			var $zhuti = $(this);
			var $headCells = $zhuti.find('.zhuti-head .zhuti-head-tr').not(':first-child').not('.shade-div');
			// 找到对应的复制表头
			var $copyHeadCells = $zhuti.siblings('.zhuti-head-copy-div').find('.zhuti-head-copy .zhuti-head-tr').not(':first-child').not('.shade-div');
			var $dataRows = $zhuti.find('.delail_list');

			var wrapStyle = {
				'white-space': 'normal',
				'overflow-wrap': 'break-word'
			};

			// 按列独立判断
			$headCells.each(function (index) {
				var headerText = $(this).text().trim();
				var headerW = measureTextWidth(headerText, '700');

				// 检查本列数据内容是否有超过shortRef的
				var colNeedLong = false;
				$dataRows.each(function () {
					var $cell = $(this).find('.delail_list_tr').eq(index);
					if ($cell.length) {
						var dataText = $cell.text().trim();
						var dataW = measureTextWidth(dataText, '400');
						if (dataW > shortRef) {
							colNeedLong = true;
							return false;
						}
					}
				});

				var threshold = colNeedLong ? longRef : shortRef;
				var maxWidthPx = Math.ceil(threshold);

				// 表头超过本列阈值才换行
				if (headerW > threshold) {
					var sizeStyle = { 'min-width': maxWidthPx + 'px', 'max-width': maxWidthPx + 'px' };
					// 原始表头
					$(this).css($.extend({}, wrapStyle, sizeStyle));
					// 复制表头（固定表头）
					$copyHeadCells.eq(index).css($.extend({}, wrapStyle, sizeStyle));
					// 数据行
					$dataRows.each(function () {
						$(this).find('.delail_list_tr').eq(index).css($.extend({}, wrapStyle, sizeStyle));
					});
				}
			});
		});
	}
	setHeaderMaxWidth();

	//设置复制表头的宽度
	function setCopyHeadWidth() {
		$(".zhuti .zhuti-head").each(function (){
			let headWidth = $(this).closest('.zhuti').width();
			let $container = $(this).closest('.zhuti').siblings('.zhuti-head-copy-div'); // 找到兄弟容器
			//$container.find('.zhuti-head-copy').width(headWidth);
			$container.width(headWidth);
			const $originalColumns = $(this).find('.zhuti-head-tr');
			const $copyColumns = $container.find('.zhuti-head-copy .zhuti-head-tr');

			$originalColumns.each(function(index) {
				const columnWidth = this.getBoundingClientRect().width;
				$copyColumns.eq(index).css({
					'width': columnWidth + 'px',
					'min-width': columnWidth + 'px',
					'max-width': columnWidth + 'px',
					'flex': '0 0 auto'
				});
			})
		})
	}
	setCopyHeadWidth();

	$('body').on('scroll', function() {
		setCopyHeadWidth();
		//球轴承改变距离顶部高度
		let top = 50;
		let bottom = 100;
		if ($(".layui-tab.layui-tab-brief.horizontal").length) {
			$(".zhuti-head-copy-div").css({'top':'100px'});
			top = 100;
			bottom = 130;
		}
		$('.zhuti').each(function() {
			const $zhuti = $(this);
			const topDistance = $zhuti.offset().top;
			const bottomDistance = topDistance + $zhuti.outerHeight(); //底部到顶部的距离
			// 找到最近的复制表头
			const $copyDiv = $zhuti.prevAll('.zhuti-head-copy-div').first();
			if (topDistance <= top && bottomDistance > bottom) {
				$copyDiv.show();
				$copyDiv.scrollLeft($zhuti.scrollLeft());
			} else {
				$copyDiv.hide();
			}
		});
		$('.zhuti').off('scroll.zhuti').on('scroll.zhuti', function () {
			$(this).prevAll('.zhuti-head-copy-div').first()
				.scrollLeft($(this).scrollLeft());
		});
	});
	$(".zhuti").on('scroll',function () {
		$(this).prevAll('.zhuti-head-copy-div').first().scrollLeft($(this).scrollLeft());
	})
	//屏幕宽度变化时，改变表头宽度
	$(window).on('resize', function() {
		setCopyHeadWidth();
	})
	//$(window).trigger('resize');
	function onElementAppear(selector, callback) {
		const observer = new MutationObserver((mutationsList) => {
			for (const mutation of mutationsList) {
				if (mutation.type === "childList" && mutation.addedNodes.length > 0) {
					mutation.addedNodes.forEach(node => {
						if (node.nodeType === 1 && node.matches(selector)) {
							callback(node); // 新元素出现时触发
						}
						// 如果新加的是一整个片段，还要检查子节点
						if (node.nodeType === 1 && node.querySelector(selector)) {
							callback(node.querySelector(selector));
						}
					});
				}
			}
		});

		observer.observe(document.body, {
			childList: true,
			subtree: true
		});

		// 如果初始就存在，也触发一次
		document.querySelectorAll(selector).forEach(el => callback(el));
	}
	//监听元素出现
	onElementAppear('.layui-tab-title', function(el){
		setTimeout(function(){
			$(window).trigger('resize');
		}, 50);
	});
	//监听tab按键
	document.addEventListener('keydown', function(e) {
		if (e.key === "Tab") {
			const active = document.activeElement;
			if (active && active.closest('.layui-tab.layui-tab-brief.horizontal')) {
				e.preventDefault();
			}
		}
	});
	//列表页遮罩
	function checkScrolls() {
		$(".zhuti").each(function() {
			const box = $(this);
			const el = box[0];

			box.on('scroll', function() {
				const shadeDiv = box.find('.shade-div');
				const copyDiv = box.siblings('.zhuti-head-copy-div').first().find('.shade-div');

				if (!shadeDiv.length) return;

				// 判断是否滚动到最右
				if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 50) {
					shadeDiv.hide();
					copyDiv.hide();
				} else {
					shadeDiv.show();
					copyDiv.show();
				}
			});
			box.trigger('scroll');
		})
	}
	function canScrollHorizontally(el, threshold = 35) {
		let contentWidth = 0;
		const headerCols = el.querySelectorAll('.zhuti-head-tr');
		headerCols.forEach(col => {
			contentWidth += col.getBoundingClientRect().width;
		});
		const containerWidth = el.getBoundingClientRect().width;
		return contentWidth - containerWidth > threshold;
	}
	function checkShadeDivs() {
		$('.zhuti').each(function() {
			const parent = $(this);
			const el = parent[0];
			const shadeDiv = parent.find('.shade-div');
			const copyDiv = parent.siblings('.zhuti-head-copy-div').first().find('.shade-div');

			if (!shadeDiv.length) return;
			if (canScrollHorizontally(el)) {
				shadeDiv.show();
				copyDiv.show();
			} else {
				shadeDiv.hide();
				copyDiv.hide();
			}
		});
	}
	checkShadeDivs();
	checkScrolls();
	//监听筛选导致的元素变化
	let targetNode = document.querySelector('.list-right');
	if (targetNode) {
		let observer = new MutationObserver(function(mutationsList) {
			for (let mutation of mutationsList) {
				if (mutation.type === 'childList') {
					setHeaderMaxWidth();
					setCopyHeadWidth();
					checkShadeDivs();
					checkScrolls();
				}
			}
		});
		let config = {
			childList: true,
			subtree: true
		};
		observer.observe(targetNode, config);
	}
	//移动端面包屑
	let originalBreadCrumbHtml = '';
	let originalNormalBreadcrumbHtml = '';
	function checkBread() {
		const screenWidth = $(window).width();
		const breadCrumb = $('.breadcrumb');
		const normalBreadcrumb = $('.mianbao');
		if (screenWidth > 768) {
			if (originalBreadCrumbHtml && breadCrumb.length) {
				breadCrumb.html(originalBreadCrumbHtml);
			}
			if (originalNormalBreadcrumbHtml && normalBreadcrumb.length) {
				normalBreadcrumb.html(originalNormalBreadcrumbHtml);
			}
			return;
		}
		// 先保存原始HTML（仅第一次执行/恢复后首次进入≤768时保存）
		if (breadCrumb.length && !originalBreadCrumbHtml) {
			originalBreadCrumbHtml = breadCrumb.html();
		}
		if (normalBreadcrumb.length && !originalNormalBreadcrumbHtml) {
			originalNormalBreadcrumbHtml = normalBreadcrumb.html();
		}

		// 处理.breadcrumb
		let text = '< Previous Page';
		if (current_lang === 'zh-cn') {
			text = '< 返回上一页';
		}
		breadCrumb.hide();
		if (breadCrumb.length) {
			const aTags = breadCrumb.find('a');
			if (aTags.length >= 1) {
				const lastATag = aTags.eq(-1);
				const href = lastATag.attr('href') || '#'; // 兜底空链接
				const html = '<li class="breadcrumb-item"><a href="'+href+'" style="text-decoration: none;">'+text+'</a></li>';
				breadCrumb.html(html); // 替换为自定义内容
			}
		}
		breadCrumb.show();

		// 处理.mianbao
		normalBreadcrumb.hide();
		if (normalBreadcrumb.length) {
			const normalATags = normalBreadcrumb.find('a');
			if (normalATags.length >= 1) {
				const lastATag = normalATags.eq(-1);
				const href = lastATag.attr('href') || '#'; // 兜底空链接
				const html = '<span class="breadcrumb-item"><a href="'+href+'" style="text-decoration: none;">'+text+'</a></span>';
				normalBreadcrumb.html(html); // 替换为自定义内容
			}
		}
		normalBreadcrumb.show();
	}
	checkBread();
	window.addEventListener('resize', function() {
		checkShadeDivs();
		checkScrolls();
		checkBread();
	})
	//列表页富文本
	function updateContentBasedOnScreenWidth() {
		if ($("#more-desc").length > 0) {
			let contentElement = document.getElementById("more-desc");
			let screenWidth = $(window).width();
			let content = contentElement.getAttribute("data-full");
			if (screenWidth <= 768) {
				if (current_lang === 'zh-cn') {
					$("#more-desc-content").text(content.slice(0, 70) + '...');
				} else {
					$("#more-desc-content").text(content.slice(0, 150) + '...');
				}
			} else {
				$("#more-desc-content").text(content.slice(0, 400) + '...');
			}
		}
	}
	updateContentBasedOnScreenWidth();
	window.addEventListener("resize", updateContentBasedOnScreenWidth);
})
