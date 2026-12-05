import { api } from '../api.js';
import { attachProductCardEvents, renderProductCard } from '../components.js';
import { escapeHtml, formatMXN, showToast, store } from '../store.js';

export async function renderAccountView(container) {
  if (!store.user) {
    container.innerHTML = `
      <section class="section-block">
        <div class="container">
          <div class="info-card" style="max-width:520px;margin:0 auto;text-align:center;padding:42px 24px;">
            <h1 class="section-title" style="margin-bottom:10px;">Mi cuenta YU Skin</h1>
            <p style="font-size:0.9rem;color:var(--text-secondary);margin-bottom:20px;">
              Inicia sesión o crea una cuenta para consultar tus pedidos, guardar productos favoritos y confirmar compras más rápido.
            </p>
            <button class="btn btn-primary" id="account-open-login">Iniciar sesión / Registrarse</button>
          </div>
        </div>
      </section>
    `;
    document.getElementById('account-open-login')?.addEventListener('click', () => {
      window.dispatchEvent(new CustomEvent('yuskin:open-auth', { detail: { mode: 'login' } }));
    });
    return;
  }

  const [{ orders }, { favorites }] = await Promise.all([api.getOrders(), api.getFavorites()]);
  const favMap = new Map(favorites.map((p) => [p.id, p]));

  container.innerHTML = `
    <section class="section-block">
      <div class="container">
        <div class="section-header">
          <div>
            <h1 class="section-title">Hola, ${escapeHtml(store.user.name)}</h1>
            <p class="section-subtitle">
              Rol de acceso: <strong>${store.user.role === 'admin' ? 'Administrador' : 'Cliente'}</strong> · ${escapeHtml(store.user.email)}
            </p>
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            ${store.user.role === 'admin' ? '<a href="#/admin" class="btn btn-primary btn-sm">Ir al Panel Administrativo</a>' : ''}
            <button class="btn btn-secondary btn-sm" id="account-logout-btn">Cerrar sesión</button>
          </div>
        </div>

        <div class="info-grid-2" style="margin-bottom:28px;">
          <div class="info-card">
            <h3>Datos de tu cuenta</h3>
            <div style="font-size:0.88rem;display:flex;flex-direction:column;gap:8px;margin-top:10px;">
              <div><strong>Nombre:</strong> ${escapeHtml(store.user.name)}</div>
              <div><strong>Correo:</strong> ${escapeHtml(store.user.email)}</div>
              <div><strong>Teléfono:</strong> ${escapeHtml(store.user.phone || 'No especificado')}</div>
              <div><strong>Dirección habitual:</strong> ${escapeHtml(store.user.address || 'No especificada')}</div>
            </div>
          </div>

          <div class="info-card">
            <h3>Resumen de actividad</h3>
            <div style="display:flex;gap:18px;margin-top:14px;">
              <div class="kpi-card" style="flex:1;">
                <div class="kpi-label">Pedidos</div>
                <div class="kpi-value">${orders.length}</div>
              </div>
              <div class="kpi-card" style="flex:1;">
                <div class="kpi-label">Favoritos</div>
                <div class="kpi-value">${favorites.length}</div>
              </div>
            </div>
          </div>
        </div>

        <div class="info-card" style="margin-bottom:28px;">
          <h2 style="font-size:1.75rem;color:var(--brand-primary);margin-bottom:14px;">Historial de pedidos</h2>
          ${orders.length === 0
            ? '<p style="font-size:0.88rem;color:var(--text-muted);">Aún no tienes pedidos registrados.</p>'
            : `<div style="display:flex;flex-direction:column;gap:14px;">
              ${orders.map((o) => `
                <div style="border:1px solid var(--border-light);border-radius:12px;padding:16px 18px;background:var(--brand-beige);">
                  <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:10px;">
                    <div>
                      <strong style="font-size:0.96rem;">${escapeHtml(o.order_code)}</strong>
                      <span style="font-size:0.78rem;color:var(--text-muted);margin-left:8px;">${escapeHtml(o.created_at)}</span>
                    </div>
                    <div style="display:flex;gap:8px;align-items:center;">
                      <span class="status-pill">${escapeHtml(o.status)}</span>
                      <strong>${formatMXN(o.total)}</strong>
                    </div>
                  </div>
                  <div style="font-size:0.82rem;color:var(--text-secondary);margin-bottom:8px;">
                    Envío: ${escapeHtml(o.shipping_address)} (${escapeHtml(o.city_state)}) · Pago: <em>${escapeHtml(o.payment_status)}</em>
                  </div>
                  <div style="display:flex;flex-wrap:wrap;gap:8px;">
                    ${(o.items || []).map((it) => `
                      <span style="background:#fff;border:1px solid var(--border-light);padding:4px 10px;border-radius:999px;font-size:0.76rem;">
                        ${it.quantity}× ${escapeHtml(it.product_name)} (${formatMXN(it.line_total)})
                      </span>
                    `).join('')}
                  </div>
                </div>
              `).join('')}
            </div>`
          }
        </div>

        <div>
          <h2 style="font-size:1.75rem;color:var(--brand-primary);margin-bottom:14px;">Tus productos favoritos</h2>
          ${favorites.length === 0
            ? '<div class="info-card"><p style="font-size:0.88rem;color:var(--text-muted);">Todavía no guardas productos en favoritos. Explora el catálogo y toca el ícono ♡ en cualquier artículo.</p></div>'
            : `<div class="product-grid" id="account-fav-grid">${favorites.map(renderProductCard).join('')}</div>`
          }
        </div>
      </div>
    </section>
  `;

  document.getElementById('account-logout-btn')?.addEventListener('click', async () => {
    await api.logout();
    store.user = null;
    store.favoriteIds.clear();
    window.dispatchEvent(new CustomEvent('yuskin:auth-changed'));
    showToast('Sesión cerrada.');
    window.location.hash = '#/';
  });

  const favGrid = document.getElementById('account-fav-grid');
  if (favGrid) {
    attachProductCardEvents(favGrid, favMap, () => renderAccountView(container));
  }
}
