$(document).ready(function() {
    //加载购物车模块
    if(current_lang != 'zh-cn') {
        var scriptURL = 'https://sdks.shopifycdn.com/buy-button/latest/buy-button-storefront.min.js';
        if (window.ShopifyBuy) {
            if (window.ShopifyBuy.UI && window.ShopifyClient) {
                ShopifyBuyInit();
            } else {
                loadScript();
            }
        } else {
            loadScript();
        }

        function loadScript() {
            var script = document.createElement('script');
            script.async = true;
            script.src = scriptURL;
            (document.getElementsByTagName('head')[0] || document.getElementsByTagName('body')[0]).appendChild(script);
            script.onload = function () {
                window.ShopifyClient = ShopifyBuy.buildClient({
                    domain: 'shop.lily-bearing.com',
                    storefrontAccessToken: 'a7d76b4d5831839d04eba8ae1eae71b8',
                });
                ShopifyBuy.UI.onReady(window.ShopifyClient).then(() => {
                    ShopifyBuyInit();
                });
            };
        }

        function ShopifyBuyInit() {
            let client = window.ShopifyClient;
            ShopifyBuy.UI.onReady(client).then(function (ui) {
                ui.createComponent('cart', {
                    options: {
                        "cart": {
                            "styles": {
                                "button": {
                                    ":hover": {
                                        "background-color": "#315a7c"
                                    },
                                    "background-color": "#36648a",
                                    ":focus": {
                                        "background-color": "#315a7c"
                                    }
                                }
                            },
                            "text": {
                                "total": "Subtotal",
                                "button": "Checkout"
                            },
                            "contents": {
                                "note": true
                            },
                            "popup": false
                        },
                    }
                });
                //获取购物车的商品数量
                const cart = ui.components.cart[0];
                setTimeout(() => {
                    let productLength = cart.lineItemCache.length || 0;
                    document.getElementById("shop-cart").textContent = productLength;
                    document.getElementById("shop-cart-phone").textContent = productLength;
                }, 2000);
            });
        }
        //唤起购物车
        function clickCartToggle() {
            setTimeout(function() {
                // 确保 iframe 存在
                var $iframe = $('iframe[name="frame-toggle"]');
                if ($iframe.length) {
                    try {
                        // 获取 iframe 的文档对象
                        var iframeDoc = $iframe[0].contentDocument || $iframe[0].contentWindow.document;

                        // 查找目标元素
                        var toggleElement = $(iframeDoc).find('.shopify-buy__cart-toggle');

                        if (toggleElement.length) {
                            toggleElement[0].click(); // 触发点击
                        } else {
                            console.log("未找到购物车按钮");
                        }
                    } catch (e) {
                        console.error("访问 iframe 内容时出错:", e);
                    }
                } else {
                    console.error("未找到 iframe");
                }
            }, 1000);
        }
        $('.pc-top-cart').off('click').on('click', function() {
            clickCartToggle();
        });
    }
})
