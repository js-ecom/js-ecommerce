function getCurrentCheckoutContext(container) {
  const dynamicOrderId =
    (container && container.getAttribute('data-order-id')) ||
    window.__JS_ORDER_ID__ ||
    `ord_${Date.now()}`;

  const rawAmount =
    (container && container.getAttribute('data-amount-pi')) ||
    window.__JS_PI_AMOUNT__ ||
    '1.5';

  const parsedAmount = Number(rawAmount);
  const dynamicAmountPi = Number.isFinite(parsedAmount) && parsedAmount > 0 ? parsedAmount : 1.5;

  const dynamicMemo =
    (container && container.getAttribute('data-memo')) ||
    window.__JS_PI_MEMO__ ||
    `Order ${dynamicOrderId}`;

  return {
    orderId: dynamicOrderId,
    amountPi: dynamicAmountPi,
    memo: dynamicMemo,
  };
}
