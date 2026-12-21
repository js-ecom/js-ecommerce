import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const origin = request.nextUrl.origin;

  const loaderScript = `
(function() {
  if (window.__JSECOMMERCE_WIDGET_LOADED__) return;
  window.__JSECOMMERCE_WIDGET_LOADED__ = true;

  var HOST_ORIGIN = ${JSON.stringify(origin)};

  function mountWidgets() {
    var targets = document.querySelectorAll('[data-jsecommerce-product]');
    targets.forEach(function(el) {
      if (el.getAttribute('data-mounted') === 'true') return;

      var storeId = el.getAttribute('data-jsecommerce-store') || 'js-hardware-s3-store';
      var productId = el.getAttribute('data-jsecommerce-product');
      if (!productId) return;

      var iframe = document.createElement('iframe');
      iframe.src = HOST_ORIGIN + '/embed/checkout?storeId=' + encodeURIComponent(storeId) + '&productId=' + encodeURIComponent(productId);
      iframe.style.width = '100%';
      iframe.style.maxWidth = '440px';
      iframe.style.height = '430px';
      iframe.style.border = 'none';
      iframe.style.overflow = 'hidden';
      iframe.style.display = 'block';
      iframe.setAttribute('loading', 'lazy');
      iframe.setAttribute('allow', 'payment');
      iframe.setAttribute('data-product-id', productId);

      el.innerHTML = '';
      el.appendChild(iframe);
      el.setAttribute('data-mounted', 'true');
    });
  }

  window.addEventListener('message', function(event) {
    if (event.origin !== HOST_ORIGIN) return;
    if (event.data && event.data.type === 'JSECOMMERCE_WIDGET_RESIZE') {
      var iframes = document.querySelectorAll('iframe[data-product-id="' + event.data.productId + '"]');
      iframes.forEach(function(frame) {
        frame.style.height = event.data.height + 'px';
      });
    }
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountWidgets);
  } else {
    mountWidgets();
  }
})();
  `.trim();

  return new NextResponse(loaderScript, {
    status: 200,
    headers: {
      'Content-Type': 'application/javascript; charset=utf-8',
      'Cache-Control': 'public, max-age=300, s-maxage=600',
      'Access-Control-Allow-Origin': '*',
    },
  });
}
