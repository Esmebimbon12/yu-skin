import { api } from './api.js';
import { renderProductIllustration } from './logo.js';
import { escapeHtml, formatMXN, showToast, store } from './store.js';

export function renderProductCard(product) {
  const isSaved = store.favoriteIds.has(product.id);
  const outOfStock = product.stock <= 0;
  const lowStock = product.stock > 0 && product.stock <= 5;
  const stockBadge = outOfStock
    ? '<span class="stock-badge stock-out">Agotado</span>'
    : lowStock
      ? `<span class="stock-badge stock-low">Quedan ${product.stock}</span>`
      : `<span class="stock-badge stock-ok">Disponible</span>`;

  return `
    <article class="product-card" data-product-id="${product.id}">
      <div class="product-stage" data-action="open-detail" data-id="${product.id}">
        <span class="product-stage-tag">${escapeHtml(product.category_name || 'Skincare')}</span>
        <button class="product-fav-btn ${isSaved ? 'saved' : ''}" data-action="toggle-fav" data-id="${product.id}" title="Guardar en favoritos" aria-label="Guardar en favoritos">
          ${isSaved ? '♥' : '♡'}
        </button>
        ${renderProductIllustration(product)}
        <div class="product-quick-overlay">
          <button type="button" class="quick-view-pill" data-action="open-detail" data-id="${product.id}">Vista rápida</button>
        </div>
      </div>
      <div class="product-brand-pill">${escapeHtml(product.brand)}</div>
      <h3 class="product-title" data-action="open-detail" data-id="${product.id}">${escapeHtml(product.name)}</h3>
      <div class="product-meta">${escapeHtml(product.presentation)} · ${escapeHtml(product.key_ingredient)}</div>
      <div class="product-card-footer">
        <div class="product-price-row">
          <span class="product-price">${formatMXN(product.price)}</span>
          ${stockBadge}
        </div>
        <div class="product-actions">
          <button class="btn btn-primary btn-sm" data-action="add-cart" data-id="${product.id}" ${outOfStock ? 'disabled' : ''}>
            ${outOfStock ? 'Sin stock' : 'Agregar al carrito'}
          </button>
          <button class="btn btn-secondary btn-sm" data-action="open-detail" data-id="${product.id}">Ficha</button>
        </div>
      </div>
    </article>
  `;
}

export function attachProductCardEvents(container, productsMap, onFavChanged) {
  container.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;
    const id = Number(btn.dataset.id);
    const product = productsMap.get(id);

    if (action === 'toggle-fav') {
      e.stopPropagation();
      if (!store.user) {
        window.dispatchEvent(new CustomEvent('yuskin:open-auth', { detail: { mode: 'login' } }));
        showToast('Inicia sesión para guardar productos en favoritos.');
        return;
      }
      try {
        const res = await api.toggleFavorite(id);
        if (res.saved) {
          store.favoriteIds.add(id);
          showToast('Producto guardado en tus favoritos.');
        } else {
          store.favoriteIds.delete(id);
          showToast('Producto eliminado de tus favoritos.');
        }
        if (onFavChanged) onFavChanged();
        else {
          btn.classList.toggle('saved', res.saved);
          btn.textContent = res.saved ? '♥' : '♡';
        }
      } catch (err) {
        showToast(err.message, true);
      }
      return;
    }

    if (action === 'add-cart' && product) {
      const ok = store.addToCart(product, 1);
      if (ok) {
        showToast(`"${product.name}" se agregó al carrito.`);
      } else {
        showToast('Este producto no tiene existencias disponibles.', true);
      }
      return;
    }

    if (action === 'open-detail') {
      openProductDetailModal(id, onFavChanged);
    }
  });
}

export async function openProductDetailModal(productId, onAfterChange) {
  const overlay = document.getElementById('product-modal-overlay');
  const content = document.getElementById('product-modal-content');
  overlay.classList.remove('hidden');
  content.innerHTML = '<div style="padding:48px;text-align:center;">Cargando ficha del producto...</div>';

  try {
    const { product, reviews } = await api.getProduct(productId);
    const isSaved = store.favoriteIds.has(product.id);
    const outOfStock = product.stock <= 0;

    content.innerHTML = `
      <button class="close-btn" id="close-product-modal" style="position:absolute;top:14px;right:18px;z-index:5;" aria-label="Cerrar ficha">&times;</button>
      <div class="product-detail-layout">
        <div class="product-detail-stage">
          ${renderProductIllustration(product)}
        </div>
        <div class="product-detail-info">
          <div class="product-brand-pill">${escapeHtml(product.brand)} · ${escapeHtml(product.category_name)}</div>
          <h2 style="font-size:2.15rem;margin-bottom:6px;">${escapeHtml(product.name)}</h2>
          <p style="font-size:0.84rem;color:var(--text-muted);margin-bottom:14px;">Presentación: <strong>${escapeHtml(product.presentation)}</strong></p>

          <div style="display:flex;align-items:center;gap:14px;margin-bottom:18px;">
            <span style="font-size:1.55rem;font-weight:700;color:var(--brand-primary);">${formatMXN(product.price)}</span>
            <span class="stock-badge ${outOfStock ? 'stock-out' : 'stock-ok'}">
              ${outOfStock ? 'Agotado actualmente' : `${product.stock} unidades disponibles`}
            </span>
          </div>

          <p style="font-size:0.9rem;color:var(--text-secondary);margin-bottom:18px;">${escapeHtml(product.description)}</p>

          <div style="background:var(--brand-beige);border:1px solid var(--border-light);border-radius:12px;padding:14px 16px;margin-bottom:20px;font-size:0.82rem;">
            <div><strong>Ingrediente destacado:</strong> ${escapeHtml(product.key_ingredient)}</div>
            <div style="margin-top:5px;"><strong>Enfoque de uso:</strong> ${escapeHtml(product.target_skin)}</div>
          </div>

          <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-bottom:22px;">
            <div class="qty-control">
              <button type="button" id="detail-qty-minus">−</button>
              <span id="detail-qty-val">1</span>
              <button type="button" id="detail-qty-plus">+</button>
            </div>
            <button class="btn btn-primary" id="detail-add-cart" ${outOfStock ? 'disabled' : ''}>
              ${outOfStock ? 'Sin existencias' : 'Agregar al carrito'}
            </button>
            <button class="btn btn-secondary" id="detail-toggle-fav">
              ${isSaved ? '♥ En favoritos' : '♡ Favoritos'}
            </button>
          </div>

          <p style="font-size:0.74rem;color:var(--text-muted);border-top:1px solid var(--border-light);padding-top:10px;">
            Nota informativa: las características mostradas son orientativas conforme a la descripción comercial del producto.
            YU Skin no realiza diagnósticos dermatológicos.
          </p>
        </div>
      </div>

      <div style="padding:24px 34px;border-top:1px solid var(--border-light);background:var(--brand-beige);">
        <h3 style="font-size:1rem;font-weight:600;color:var(--brand-primary);margin-bottom:12px;">Opiniones de compradores (${reviews.length})</h3>
        <div id="detail-reviews-list" style="display:flex;flex-direction:column;gap:10px;margin-bottom:16px;">
          ${reviews.length === 0
            ? '<p style="font-size:0.84rem;color:var(--text-muted);">Aún no hay reseñas para este producto. ¡Sé la primera persona en compartir tu experiencia!</p>'
            : reviews.map((r) => `
              <div style="background:#fff;padding:12px 16px;border-radius:12px;border:1px solid var(--border-light);">
                <div style="display:flex;justify-content:space-between;font-size:0.8rem;margin-bottom:4px;">
                  <strong>${escapeHtml(r.author_name)}</strong>
                  <span style="color:var(--brand-primary);">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</span>
                </div>
                <p style="font-size:0.84rem;color:var(--text-secondary);">${escapeHtml(r.comment)}</p>
              </div>
            `).join('')}
        </div>

        ${store.user ? `
          <form id="detail-review-form" style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
            <select id="review-rating" class="select-control" aria-label="Calificación">
              <option value="5">★★★★★ (5)</option>
              <option value="4">★★★★☆ (4)</option>
              <option value="3">★★★☆☆ (3)</option>
              <option value="2">★★☆☆☆ (2)</option>
              <option value="1">★☆☆☆☆ (1)</option>
            </select>
            <input type="text" id="review-comment" class="input-control" placeholder="Escribe una opinión breve del producto..." style="flex:1;min-width:220px;" required>
            <button type="submit" class="btn btn-primary btn-sm">Publicar reseña</button>
          </form>
        ` : '<p style="font-size:0.8rem;color:var(--text-muted);">Inicia sesión para publicar una reseña.</p>'}
      </div>
    `;

    let qty = 1;
    const qtyEl = document.getElementById('detail-qty-val');
    document.getElementById('detail-qty-minus')?.addEventListener('click', () => {
      if (qty > 1) {
        qty -= 1;
        qtyEl.textContent = String(qty);
      }
    });
    document.getElementById('detail-qty-plus')?.addEventListener('click', () => {
      if (qty < product.stock) {
        qty += 1;
        qtyEl.textContent = String(qty);
      }
    });

    document.getElementById('detail-add-cart')?.addEventListener('click', () => {
      if (store.addToCart(product, qty)) {
        showToast(`Se agregaron ${qty} unidad(es) de "${product.name}" al carrito.`);
        overlay.classList.add('hidden');
      }
    });

    document.getElementById('detail-toggle-fav')?.addEventListener('click', async () => {
      if (!store.user) {
        window.dispatchEvent(new CustomEvent('yuskin:open-auth', { detail: { mode: 'login' } }));
        showToast('Inicia sesión para guardar en favoritos.');
        return;
      }
      const res = await api.toggleFavorite(product.id);
      if (res.saved) store.favoriteIds.add(product.id);
      else store.favoriteIds.delete(product.id);
      document.getElementById('detail-toggle-fav').textContent = res.saved ? '♥ En favoritos' : '♡ Favoritos';
      showToast(res.saved ? 'Guardado en favoritos.' : 'Quitado de favoritos.');
      if (onAfterChange) onAfterChange();
    });

    document.getElementById('detail-review-form')?.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const rating = Number(document.getElementById('review-rating').value);
      const comment = document.getElementById('review-comment').value.trim();
      try {
        await api.addReview(product.id, { rating, comment });
        showToast('¡Gracias por compartir tu reseña!');
        openProductDetailModal(product.id, onAfterChange);
      } catch (err) {
        showToast(err.message, true);
      }
    });

    document.getElementById('close-product-modal')?.addEventListener('click', () => {
      overlay.classList.add('hidden');
    });
  } catch (err) {
    content.innerHTML = `<div style="padding:36px;text-align:center;">${escapeHtml(err.message)}</div>`;
  }
}
