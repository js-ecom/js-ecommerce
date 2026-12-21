(function () {
  const PLUGIN_ID = 'pi-loyalty-booster';
  const scriptEl = document.querySelector(`script[data-plugin-id="${PLUGIN_ID}"]`);
  const storeId = scriptEl ? scriptEl.getAttribute('data-store-id') : 'default-store';

  function mountLoyaltyWidget() {
    const container = document.getElementById(`plugin-mount-${PLUGIN_ID}`);
    if (!container || container.getAttribute('data-initialized') === 'true') return;
    container.setAttribute('data-initialized', 'true');

    container.innerHTML = `
      <div style="
        border: 1px solid #f59e0b;
        background: linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%);
        border-radius: 10px;
        padding: 12px 14px;
        font-family: system-ui, -apple-system, sans-serif;
        color: #78350f;
      ">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <strong style="font-size:13px;">Pi Pioneer Loyalty Booster</strong>
          <span style="font-size:11px;background:#f59e0b;color:#fff;padding:2px 8px;border-radius:999px;font-weight:600;">
            +5% PI Rebate
          </span>
        </div>
        <p style="margin:6px 0 10px 0;font-size:12px;line-height:1.4;">
          Pay with Pi Network Mainnet on <strong>${storeId}</strong> to earn instant Pioneer loyalty points on this order.
        </p>
        <button
          type="button"
          id="pi-loyalty-claim-btn"
          style="
            background:#78350f;
            color:#fff;
            border:none;
            border-radius:6px;
            padding:6px 12px;
            font-size:12px;
            font-weight:600;
            cursor:pointer;
          "
        >
          Activate Pioneer Rebate
        </button>
        <span id="pi-loyalty-status" style="margin-left:8px;font-size:11px;font-weight:600;"></span>
      </div>
    `;

    const claimBtn = document.getElementById('pi-loyalty-claim-btn');
    const statusEl = document.getElementById('pi-loyalty-status');

    if (claimBtn && statusEl) {
      claimBtn.addEventListener('click', function () {
        window.__OMNI_PI_LOYALTY_ACTIVE__ = {
          storeId,
          rebatePercent: 5,
          activatedAt: new Date().toISOString(),
        };
        claimBtn.disabled = true;
        claimBtn.style.opacity = '0.65';
        claimBtn.textContent = 'Rebate Applied';
        statusEl.textContent = 'Active for Pi Mainnet checkout';
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountLoyaltyWidget);
  } else {
    mountLoyaltyWidget();
  }
})();
