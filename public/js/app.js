import { api } from './api.js';
import { renderHeaderLogo, renderProductIllustration } from './logo.js';
import { escapeHtml, formatMXN, showToast, store } from './store.js';
import { renderHomeView } from './views/home.js';
import { renderCatalogView } from './views/catalog.js';
import { renderAboutView, renderCategoriesView, renderContactView, renderPoliciesView, renderPromotionsView } from './views/pages.js';
import { renderCheckoutView } from './views/checkout.js';
import { renderAccountView } from './views/account.js';
import { renderAdminView } from './views/admin.js';

function initLogos() {
  const headerLogo = document.getElementById('header-logo');
  const footerLogo = document.getElementById('footer-logo');
  if (headerLogo) headerLogo.innerHTML = renderHeaderLogo();
  if (footerLogo) footerLogo.innerHTML = renderHeaderLogo();
}

function updateHeaderAuthUI() {
  const label = document.getElementById('header-account-label');
  const adminLink = document.getElementById('nav-admin-link');
  if (store.user) {
    const firstName = store.user.name.split(' ')[0];
    label.textContent = firstName;
    adminLink.classList.toggle('hidden', store.user.role !== 'admin');
  } else {
    label.textContent = 'Cuenta';
    adminLink.classList.add('hidden');
  }
}

function renderCartDrawer() {
  const badge = document.getElementById('cart-badge');
  const body = document.getElementById('cart-drawer-body');
  const footer = document.getElementById('cart-drawer-footer');

  badge.textContent = String(store.cartCount());

  if (store.cart.length === 0) {
    body.innerHTML = `
      <div style="text-align:center;padding:48px 16px;">
        <p style="font-size:0.94rem;color:var(--text-secondary);margin-bottom:16px;">Tu carrito está vacío.</p>
        <a href="#/catalogo" class="btn btn-primary btn-sm" id="drawer-go-catalog">Explorar productos</a>
      </div>
    `;
    footer.innerHTML = '';
    document.getElementById('drawer-go-catalog')?.addEventListener('click', closeCartDrawer);
    return;
  }

  body.innerHTML = store.cart.map((item) => `
    <div class="cart-item">
      <div class="cart-item-thumb">${renderProductIllustration(item, 60)}</div>
      <div>
        <div style="font-size:0.7rem;font-weight:600;color:var(--brand-primary);text-transform:uppercase;">${escapeHtml(item.brand)}</div>
        <div style="font-size:0.86rem;font-weight:600;line-height:1.3;margin-bottom:6px;">${escapeHtml(item.name)}</div>
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <div class="qty-control">
            <button type="button" data-cart-dec="${item.productId}">−</button>
            <span>${item.quantity}</span>
            <button type="button" data-cart-inc="${item.productId}">+</button>
          </div>
          <div style="display:flex;align-items:center;gap:10px;">
            <strong style="font-size:0.88rem;">${formatMXN(item.price * item.quantity)}</strong>
            <button type="button" data-cart-del="${item.productId}" style="background:none;border:none;color:var(--text-muted);cursor:pointer;font-size:1.1rem;" title="Eliminar">&times;</button>
          </div>
        </div>
      </div>
    </div>
  `).join('');

  body.querySelectorAll('[data-cart-dec]').forEach((b) => b.addEventListener('click', () => store.updateCartQty(Number(b.dataset.cartDec), -1)));
  body.querySelectorAll('[data-cart-inc]').forEach((b) => b.addEventListener('click', () => store.updateCartQty(Number(b.dataset.cartInc), 1)));
  body.querySelectorAll('[data-cart-del]').forEach((b) => b.addEventListener('click', () => store.removeFromCart(Number(b.dataset.cartDel))));

  const subtotal = store.cartSubtotal();
  footer.innerHTML = `
    <div style="display:flex;justify-content:space-between;margin-bottom:6px;font-size:0.9rem;">
      <span>Subtotal estimado</span>
      <strong>${formatMXN(subtotal)}</strong>
    </div>
    <p style="font-size:0.75rem;color:var(--text-muted);margin-bottom:14px;">
      ${subtotal >= 899 ? '¡Calificas para envío gratuito!' : `Te faltan ${formatMXN(899 - subtotal)} para envío gratis (envío estándar $99.00).`}
    </p>
    <a href="#/checkout" class="btn btn-primary" style="width:100%;" id="drawer-checkout-btn">Continuar con el pedido</a>
  `;

  document.getElementById('drawer-checkout-btn')?.addEventListener('click', closeCartDrawer);
}

function openCartDrawer() {
  renderCartDrawer();
  document.getElementById('cart-overlay').classList.remove('hidden');
  document.getElementById('cart-drawer').classList.remove('hidden');
}

function closeCartDrawer() {
  document.getElementById('cart-overlay').classList.add('hidden');
  document.getElementById('cart-drawer').classList.add('hidden');
}

function openAuthModal(initialMode = 'login') {
  const overlay = document.getElementById('auth-modal-overlay');
  const content = document.getElementById('auth-modal-content');
  let mode = initialMode;

  function draw() {
    content.innerHTML = `
      <button class="close-btn" id="close-auth-modal" style="position:absolute;top:12px;right:16px;" aria-label="Cerrar">&times;</button>
      <div style="display:flex;gap:8px;margin-bottom:18px;">
        <button class="filter-pill ${mode === 'login' ? 'active' : ''}" id="tab-login">Iniciar sesión</button>
        <button class="filter-pill ${mode === 'register' ? 'active' : ''}" id="tab-register">Crear cuenta</button>
      </div>

      <h2 style="font-size:1.85rem;color:var(--brand-primary);margin-bottom:6px;">
        ${mode === 'login' ? 'Bienvenida/o a YU Skin' : 'Crea tu cuenta de cliente'}
      </h2>
      <p style="font-size:0.82rem;color:var(--text-secondary);margin-bottom:16px;">
        ${mode === 'login' ? 'Accede con tu correo y contraseña para consultar pedidos y favoritos.' : 'Regístrate para guardar favoritos y realizar pedidos.'}
      </p>

      <div id="auth-error-box" class="form-error hidden"></div>

      <form id="auth-form">
        ${mode === 'register' ? `
          <div class="form-group">
            <label for="auth-name">Nombre completo</label>
            <input type="text" id="auth-name" class="input-control" required placeholder="Ej. Andrea López">
          </div>
        ` : ''}
        <div class="form-group">
          <label for="auth-email">Correo electrónico</label>
          <input type="email" id="auth-email" class="input-control" required placeholder="nombre@ejemplo.com">
        </div>
        <div class="form-group">
          <label for="auth-password">Contraseña</label>
          <input type="password" id="auth-password" class="input-control" required minlength="6" placeholder="Mínimo 6 caracteres">
        </div>
        ${mode === 'register' ? `
          <div class="form-group">
            <label for="auth-address">Dirección (opcional)</label>
            <input type="text" id="auth-address" class="input-control" placeholder="Ciudad o Estado de México">
          </div>
        ` : ''}
        <button type="submit" class="btn btn-primary" style="width:100%;margin-top:6px;">
          ${mode === 'login' ? 'Entrar a mi cuenta' : 'Registrarme'}
        </button>
      </form>

      ${mode === 'login' ? `
        <div style="margin-top:18px;padding-top:14px;border-top:1px solid var(--border-light);">
          <div style="font-size:0.74rem;font-weight:600;color:var(--text-muted);margin-bottom:8px;">Cuentas de demostración (Guion técnico):</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-nude btn-sm" id="demo-fill-client">Demo Cliente (Andrea)</button>
            <button type="button" class="btn btn-secondary btn-sm" id="demo-fill-admin">Demo Administrador</button>
          </div>
        </div>
      ` : ''}
    `;

    document.getElementById('close-auth-modal').addEventListener('click', () => overlay.classList.add('hidden'));
    document.getElementById('tab-login').addEventListener('click', () => { mode = 'login'; draw(); });
    document.getElementById('tab-register').addEventListener('click', () => { mode = 'register'; draw(); });

    document.getElementById('demo-fill-client')?.addEventListener('click', () => {
      document.getElementById('auth-email').value = 'andrea.demo@yuskin.mx';
      document.getElementById('auth-password').value = 'Cliente2026!';
    });
    document.getElementById('demo-fill-admin')?.addEventListener('click', () => {
      document.getElementById('auth-email').value = 'admin@yuskin.mx';
      document.getElementById('auth-password').value = 'AdminYuSkin2026!';
    });

    document.getElementById('auth-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const errBox = document.getElementById('auth-error-box');
      errBox.classList.add('hidden');

      try {
        let res;
        if (mode === 'login') {
          res = await api.login({
            email: document.getElementById('auth-email').value,
            password: document.getElementById('auth-password').value
          });
        } else {
          res = await api.register({
            name: document.getElementById('auth-name').value,
            email: document.getElementById('auth-email').value,
            password: document.getElementById('auth-password').value,
            address: document.getElementById('auth-address').value
          });
        }
        store.user = res.user;
        await loadUserFavorites();
        updateHeaderAuthUI();
        overlay.classList.add('hidden');
        showToast(`Sesión iniciada como ${res.user.name}`);
        route();
      } catch (err) {
        errBox.textContent = err.message;
        errBox.classList.remove('hidden');
      }
    });
  }

  overlay.classList.remove('hidden');
  draw();
}

async function loadUserFavorites() {
  store.favoriteIds.clear();
  if (!store.user) return;
  try {
    const { favorites } = await api.getFavorites();
    favorites.forEach((f) => store.favoriteIds.add(f.id));
  } catch {
    // ignore
  }
}

async function route() {
  const hash = window.location.hash || '#/';
  const path = hash.replace(/^#/, '').split('#')[0] || '/';
  const main = document.getElementById('app-main');

  document.querySelectorAll('.nav-link').forEach((link) => {
    link.classList.toggle('active', link.dataset.route === path);
  });

  // Cerrar menú móvil al navegar
  document.getElementById('main-nav').classList.remove('open');
  window.scrollTo({ top: 0, behavior: 'instant' });

  try {
    if (path === '/' || path === '') await renderHomeView(main);
    else if (path === '/catalogo') await renderCatalogView(main);
    else if (path === '/categorias') await renderCategoriesView(main);
    else if (path === '/promociones') renderPromotionsView(main);
    else if (path === '/nosotros') renderAboutView(main);
    else if (path === '/contacto') renderContactView(main);
    else if (path === '/politicas') renderPoliciesView(main);
    else if (path === '/checkout') renderCheckoutView(main);
    else if (path === '/cuenta') await renderAccountView(main);
    else if (path === '/admin') await renderAdminView(main);
    else await renderHomeView(main);
    const targetId = hash.split('#')[2];
    if (targetId) requestAnimationFrame(() => document.getElementById(decodeURIComponent(targetId))?.scrollIntoView({ behavior: 'smooth' }));
  } catch (err) {
    main.innerHTML = `<div class="container section-block"><div class="form-error">${escapeHtml(err.message)}</div></div>`;
  }
}

async function bootstrap() {
  initLogos();
  renderCartDrawer();

  try {
    const [meRes, catRes] = await Promise.all([api.me(), api.getCategories()]);
    store.user = meRes.user;
    store.categories = catRes.categories;
    await loadUserFavorites();
  } catch {
    // continue gracefully
  }

  updateHeaderAuthUI();

  document.getElementById('open-cart-btn').addEventListener('click', openCartDrawer);
  document.getElementById('close-cart-btn').addEventListener('click', closeCartDrawer);
  document.getElementById('cart-overlay').addEventListener('click', closeCartDrawer);

  document.getElementById('account-btn').addEventListener('click', () => {
    if (store.user) window.location.hash = '#/cuenta';
    else openAuthModal('login');
  });

  document.getElementById('mobile-menu-btn').addEventListener('click', () => {
    document.getElementById('main-nav').classList.toggle('open');
  });

  document.getElementById('header-search-form').addEventListener('submit', (e) => {
    e.preventDefault();
    store.catalogFilters.search = document.getElementById('header-search-input').value.trim();
    window.location.hash = '#/catalogo';
    if (window.location.hash === '#/catalogo') route();
  });

  document.getElementById('product-modal-overlay').addEventListener('click', (e) => {
    if (e.target.id === 'product-modal-overlay') e.target.classList.add('hidden');
  });

  document.getElementById('auth-modal-overlay').addEventListener('click', (e) => {
    if (e.target.id === 'auth-modal-overlay') e.target.classList.add('hidden');
  });

  window.addEventListener('yuskin:cart-updated', renderCartDrawer);
  window.addEventListener('yuskin:auth-changed', () => {
    updateHeaderAuthUI();
    route();
  });
  window.addEventListener('yuskin:open-auth', (e) => openAuthModal(e.detail?.mode || 'login'));
  window.addEventListener('hashchange', route);

  await route();
}

bootstrap();
