import { api } from '../api.js';
import { escapeHtml, formatMXN, showToast, store } from '../store.js';

export function renderCheckoutView(container) {
  if (store.cart.length === 0) {
    container.innerHTML = `
      <section class="section-block">
        <div class="container">
          <div class="info-card" style="text-align:center;padding:48px 24px;">
            <h1 class="section-title" style="margin-bottom:10px;">Tu carrito está vacío</h1>
            <p style="font-size:0.9rem;color:var(--text-secondary);margin-bottom:20px;">
              Agrega productos desde el catálogo para revisar tu resumen de compra y registrar tu pedido.
            </p>
            <a href="#/catalogo" class="btn btn-primary">Ir al catálogo</a>
          </div>
        </div>
      </section>
    `;
    return;
  }

  let appliedPromo = null;

  function computeTotals() {
    const subtotal = store.cartSubtotal();
    const discount = appliedPromo ? Number(((subtotal * appliedPromo.discount_percent) / 100).toFixed(2)) : 0;
    const afterDiscount = Math.max(0, subtotal - discount);
    const shipping = afterDiscount >= 899 ? 0 : 99;
    const total = Number((afterDiscount + shipping).toFixed(2));
    return { subtotal, discount, shipping, total };
  }

  function draw() {
    const { subtotal, discount, shipping, total } = computeTotals();
    container.innerHTML = `
      <section class="section-block">
        <div class="container">
          <div class="section-header">
            <div>
              <h1 class="section-title">Confirmar pedido</h1>
              <p class="section-subtitle">Revisa tus productos, datos de envío e importe final antes de registrar tu orden</p>
            </div>
            <a href="#/catalogo" class="btn btn-secondary btn-sm">Seguir explorando</a>
          </div>

          ${!store.user ? `
            <div class="nude-banner" style="padding:20px 24px;margin-bottom:24px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
              <div>
                <strong>Inicia sesión para registrar tu pedido</strong>
                <p style="font-size:0.84rem;color:var(--text-secondary);">Necesitas una cuenta de cliente para consultar el seguimiento de tu compra en tu historial.</p>
              </div>
              <button class="btn btn-primary btn-sm" id="checkout-login-btn">Iniciar sesión / Crear cuenta</button>
            </div>
          ` : ''}

          <div class="checkout-grid">
            <form class="info-card" id="checkout-form">
              <h3>1. Datos de envío</h3>
              <div class="form-group" style="margin-top:14px;">
                <label for="chk-name">Nombre completo del destinatario</label>
                <input type="text" id="chk-name" class="input-control" required value="${escapeHtml(store.user?.name || '')}">
              </div>
              <div class="form-group">
                <label for="chk-email">Correo electrónico para notificaciones</label>
                <input type="email" id="chk-email" class="input-control" required value="${escapeHtml(store.user?.email || '')}">
              </div>
              <div class="form-group">
                <label for="chk-address">Dirección completa (calle, número, colonia y CP)</label>
                <input type="text" id="chk-address" class="input-control" required value="${escapeHtml(store.user?.address || '')}" placeholder="Ej. Av. Lomas Verdes 120, Col. Jardines, CP 53120">
              </div>
              <div class="form-group">
                <label for="chk-city">Ciudad y Estado</label>
                <input type="text" id="chk-city" class="input-control" required value="Estado de México" placeholder="Ej. Ciudad de México / Estado de México">
              </div>
              <div class="form-group">
                <label for="chk-notes">Referencias de entrega (opcional)</label>
                <input type="text" id="chk-notes" class="input-control" placeholder="Ej. Entregar en horario vespertino">
              </div>

              <h3 style="margin-top:22px;">2. Módulo de pago</h3>
              <div class="payment-ready-box">
                <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
                  <strong style="color:var(--brand-primary);">Pasarela de pagos electrónicos</strong>
                  <span class="status-pill">Preparado para integración</span>
                </div>
                <p style="font-size:0.83rem;color:var(--text-secondary);">
                  El flujo de compra de YU Skin deja preparado el punto de conexión para integrar una pasarela de pago externa
                  en una etapa posterior. <strong>No se solicitan datos bancarios ni se procesan cobros reales actualmente.</strong>
                </p>
              </div>

              <button type="submit" class="btn btn-primary" style="width:100%;margin-top:20px;" ${!store.user ? 'disabled' : ''}>
                Confirmar y registrar pedido (${formatMXN(total)})
              </button>
            </form>

            <div class="info-card">
              <h3>Resumen de compra</h3>
              <div style="margin-top:12px;display:flex;flex-direction:column;gap:10px;">
                ${store.cart.map((item) => `
                  <div style="display:flex;justify-content:space-between;gap:10px;font-size:0.85rem;padding-bottom:8px;border-bottom:1px solid var(--border-light);">
                    <div>
                      <strong>${escapeHtml(item.name)}</strong>
                      <div style="font-size:0.76rem;color:var(--text-muted);">${escapeHtml(item.brand)} · Cant: ${item.quantity}</div>
                    </div>
                    <span style="font-weight:600;">${formatMXN(item.price * item.quantity)}</span>
                  </div>
                `).join('')}
              </div>

              <div style="display:flex;gap:8px;margin-top:16px;">
                <input type="text" id="promo-code-input" class="input-control" placeholder="Código promocional (ej. YUSKIN10)" style="flex:1;" value="${escapeHtml(appliedPromo?.code || '')}">
                <button type="button" class="btn btn-nude btn-sm" id="apply-promo-btn">Aplicar</button>
              </div>
              ${appliedPromo ? `<p style="font-size:0.78rem;color:var(--success);margin-top:6px;">Cupón <strong>${escapeHtml(appliedPromo.code)}</strong> aplicado (${appliedPromo.discount_percent}% dto.)</p>` : ''}

              <div style="margin-top:18px;display:flex;flex-direction:column;gap:8px;font-size:0.88rem;border-top:1px solid var(--border-light);padding-top:14px;">
                <div style="display:flex;justify-content:space-between;">
                  <span>Subtotal</span>
                  <span>${formatMXN(subtotal)}</span>
                </div>
                ${discount > 0 ? `
                  <div style="display:flex;justify-content:space-between;color:var(--success);">
                    <span>Descuento</span>
                    <span>-${formatMXN(discount)}</span>
                  </div>
                ` : ''}
                <div style="display:flex;justify-content:space-between;">
                  <span>Envío estimado (2 a 4 días hábiles)</span>
                  <span>${shipping === 0 ? '<strong style="color:var(--success);">Gratis</strong>' : formatMXN(shipping)}</span>
                </div>
                <div style="display:flex;justify-content:space-between;font-size:1.1rem;font-weight:700;color:var(--brand-primary);padding-top:8px;border-top:1px solid var(--border-light);">
                  <span>Total</span>
                  <span>${formatMXN(total)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    `;

    document.getElementById('checkout-login-btn')?.addEventListener('click', () => {
      window.dispatchEvent(new CustomEvent('yuskin:open-auth', { detail: { mode: 'login' } }));
    });

    document.getElementById('apply-promo-btn')?.addEventListener('click', async () => {
      const code = document.getElementById('promo-code-input').value.trim();
      if (!code) return;
      try {
        const res = await api.validatePromo(code);
        appliedPromo = res.promotion;
        showToast(`Código ${appliedPromo.code} aplicado.`);
        draw();
      } catch (err) {
        appliedPromo = null;
        showToast(err.message, true);
        draw();
      }
    });

    document.getElementById('checkout-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!store.user) {
        window.dispatchEvent(new CustomEvent('yuskin:open-auth', { detail: { mode: 'login' } }));
        return;
      }
      try {
        const res = await api.createOrder({
          customerName: document.getElementById('chk-name').value,
          customerEmail: document.getElementById('chk-email').value,
          shippingAddress: document.getElementById('chk-address').value,
          cityState: document.getElementById('chk-city').value,
          notes: document.getElementById('chk-notes').value,
          promoCode: appliedPromo?.code || '',
          items: store.cart.map((i) => ({ productId: i.productId, quantity: i.quantity }))
        });
        store.clearCart();
        showToast(`Pedido ${res.order.order_code} registrado correctamente.`);
        container.innerHTML = `
          <section class="section-block">
            <div class="container">
              <div class="info-card" style="max-width:660px;margin:0 auto;text-align:center;padding:42px 28px;">
                <span class="status-pill" style="margin-bottom:12px;">Pedido registrado</span>
                <h1 class="section-title" style="margin-bottom:8px;">¡Gracias por tu pedido!</h1>
                <p style="font-size:0.94rem;color:var(--text-secondary);margin-bottom:16px;">
                  Tu orden <strong>${escapeHtml(res.order.order_code)}</strong> quedó guardada con estado <strong>${escapeHtml(res.order.status)}</strong>.
                </p>
                <div class="payment-ready-box" style="text-align:left;margin-bottom:22px;">
                  <strong>Estado del módulo de pago:</strong> ${escapeHtml(res.order.payment_status)}<br>
                  <span style="font-size:0.82rem;color:var(--text-secondary);">Total registrado: ${formatMXN(res.order.total)} · Puedes consultar el avance en tu historial de pedidos.</span>
                </div>
                <div style="display:flex;justify-content:center;gap:12px;flex-wrap:wrap;">
                  <a href="#/cuenta" class="btn btn-primary">Ver mis pedidos</a>
                  <a href="#/catalogo" class="btn btn-secondary">Volver al catálogo</a>
                </div>
              </div>
            </div>
          </section>
        `;
      } catch (err) {
        showToast(err.message, true);
      }
    });
  }

  draw();
}
