import { api } from '../api.js';
import { escapeHtml, formatMXN, showToast, store } from '../store.js';

export async function renderAdminView(container) {
  if (!store.user || store.user.role !== 'admin') {
    container.innerHTML = `
      <section class="section-block">
        <div class="container">
          <div class="info-card" style="max-width:560px;margin:0 auto;text-align:center;padding:42px 28px;">
            <span class="stock-badge stock-out" style="margin-bottom:12px;">Acceso restringido (403)</span>
            <h1 class="section-title" style="margin-bottom:10px;">Panel Administrativo</h1>
            <p style="font-size:0.9rem;color:var(--text-secondary);margin-bottom:20px;">
              Esta sección está protegida y disponible únicamente para cuentas con rol de <strong>Administrador</strong>.
              El control de permisos se verifica tanto en la interfaz como en cada operación del servidor.
            </p>
            <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;">
              <button class="btn btn-primary btn-sm" id="admin-guard-login">Iniciar sesión con cuenta administrativa</button>
              <a href="#/" class="btn btn-secondary btn-sm">Volver a la tienda</a>
            </div>
          </div>
        </div>
      </section>
    `;
    document.getElementById('admin-guard-login')?.addEventListener('click', () => {
      window.dispatchEvent(new CustomEvent('yuskin:open-auth', { detail: { mode: 'login' } }));
    });
    return;
  }

  let activeTab = 'resumen';
  let editingProduct = null;

  const tabs = [
    { id: 'resumen', label: 'Resumen' },
    { id: 'productos', label: 'Productos' },
    { id: 'categorias', label: 'Categorías' },
    { id: 'inventario', label: 'Inventario' },
    { id: 'pedidos', label: 'Pedidos' },
    { id: 'usuarios', label: 'Usuarios' },
    { id: 'promociones', label: 'Promociones' },
    { id: 'mensajes', label: 'Mensajes' }
  ];

  async function renderTab() {
    container.innerHTML = `
      <section class="section-block">
        <div class="container">
          <div class="section-header">
            <div>
              <h1 class="section-title">Panel Administrativo · YU Skin</h1>
              <p class="section-subtitle">Gestión interna de catálogo, inventario, pedidos, usuarios y promociones</p>
            </div>
            <a href="#/catalogo" class="btn btn-secondary btn-sm">Ver catálogo público</a>
          </div>

          <div class="admin-layout">
            <aside class="admin-sidebar">
              ${tabs.map((t) => `
                <button class="admin-tab-btn ${activeTab === t.id ? 'active' : ''}" data-admin-tab="${t.id}">
                  ${t.label}
                </button>
              `).join('')}
            </aside>
            <div class="admin-panel-card" id="admin-tab-content">
              <div style="padding:24px;text-align:center;color:var(--text-muted);">Cargando módulo...</div>
            </div>
          </div>
        </div>
      </section>
    `;

    container.querySelectorAll('[data-admin-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.adminTab;
        editingProduct = null;
        renderTab();
      });
    });

    const content = document.getElementById('admin-tab-content');
    try {
      if (activeTab === 'resumen') await renderResumen(content);
      else if (activeTab === 'productos') await renderProductos(content);
      else if (activeTab === 'categorias') await renderCategorias(content);
      else if (activeTab === 'inventario') await renderInventario(content);
      else if (activeTab === 'pedidos') await renderPedidos(content);
      else if (activeTab === 'usuarios') await renderUsuarios(content);
      else if (activeTab === 'promociones') await renderPromociones(content);
      else if (activeTab === 'mensajes') await renderMensajes(content);
    } catch (err) {
      content.innerHTML = `<div class="form-error">${escapeHtml(err.message)}</div>`;
    }
  }

  async function renderResumen(content) {
    const { stats, lowStockProducts, recentOrders } = await api.adminSummary();
    content.innerHTML = `
      <h2 style="font-size:1.7rem;color:var(--brand-primary);margin-bottom:16px;">Vista general de la tienda</h2>
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">Productos activos</div>
          <div class="kpi-value">${stats.activeProducts} / ${stats.totalProducts}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Pedidos totales</div>
          <div class="kpi-value">${stats.totalOrders}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Cuentas registradas</div>
          <div class="kpi-value">${stats.totalUsers}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Importe en pedidos</div>
          <div class="kpi-value" style="font-size:1.55rem;">${formatMXN(stats.totalRevenue)}</div>
        </div>
      </div>

      <div class="info-grid-2">
        <div>
          <h3 style="font-size:1rem;color:var(--brand-primary);margin-bottom:10px;">Productos con menor existencia</h3>
          <div class="data-table-wrap">
            <table class="data-table">
              <thead><tr><th>Producto</th><th>Marca</th><th>Stock</th></tr></thead>
              <tbody>
                ${lowStockProducts.map((p) => `
                  <tr>
                    <td>${escapeHtml(p.name)}</td>
                    <td>${escapeHtml(p.brand)}</td>
                    <td><span class="stock-badge ${p.stock <= 5 ? 'stock-low' : 'stock-ok'}">${p.stock} u.</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
        <div>
          <h3 style="font-size:1rem;color:var(--brand-primary);margin-bottom:10px;">Últimos pedidos registrados</h3>
          <div class="data-table-wrap">
            <table class="data-table">
              <thead><tr><th>Orden</th><th>Cliente</th><th>Estado</th><th>Total</th></tr></thead>
              <tbody>
                ${recentOrders.map((o) => `
                  <tr>
                    <td><strong>${escapeHtml(o.order_code)}</strong></td>
                    <td>${escapeHtml(o.customer_name)}</td>
                    <td><span class="status-pill">${escapeHtml(o.status)}</span></td>
                    <td>${formatMXN(o.total)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  async function renderProductos(content) {
    const [{ products }, { categories }] = await Promise.all([api.adminProducts(), api.getCategories()]);
    store.categories = categories;

    content.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:18px;">
        <h2 style="font-size:1.7rem;color:var(--brand-primary);">Gestión de productos (${products.length})</h2>
        <button class="btn btn-primary btn-sm" id="admin-new-prod-btn">+ Nuevo producto</button>
      </div>

      <div id="admin-prod-form-wrap" class="${editingProduct ? '' : 'hidden'}" style="background:var(--brand-beige);padding:20px;border-radius:12px;border:1px solid var(--border-light);margin-bottom:22px;">
        <h3 style="margin-bottom:14px;">${editingProduct && editingProduct.id ? `Editar: ${escapeHtml(editingProduct.name)}` : 'Registrar nuevo producto'}</h3>
        <form id="admin-prod-form">
          <div class="info-grid-2">
            <div class="form-group">
              <label>Nombre del producto</label>
              <input type="text" id="ap-name" class="input-control" required value="${escapeHtml(editingProduct?.name || '')}">
            </div>
            <div class="form-group">
              <label>Marca</label>
              <input type="text" id="ap-brand" class="input-control" required value="${escapeHtml(editingProduct?.brand || '')}">
            </div>
            <div class="form-group">
              <label>Categoría</label>
              <select id="ap-category" class="select-control" required>
                ${categories.map((c) => `<option value="${c.id}" ${editingProduct?.category_id === c.id ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label>Precio (MXN)</label>
              <input type="number" step="0.01" min="0" id="ap-price" class="input-control" required value="${editingProduct?.price ?? ''}">
            </div>
            <div class="form-group">
              <label>Presentación (ej. 50 ml · Gotero)</label>
              <input type="text" id="ap-pres" class="input-control" required value="${escapeHtml(editingProduct?.presentation || '')}">
            </div>
            <div class="form-group">
              <label>Existencias iniciales / actuales</label>
              <input type="number" min="0" id="ap-stock" class="input-control" required value="${editingProduct?.stock ?? 10}">
            </div>
            <div class="form-group">
              <label>Ingrediente destacado</label>
              <input type="text" id="ap-ing" class="input-control" value="${escapeHtml(editingProduct?.key_ingredient || '')}">
            </div>
            <div class="form-group">
              <label>Tipo de envase visual</label>
              <select id="ap-container" class="select-control">
                ${['dropper', 'pump', 'sunscreen', 'toner', 'mask', 'jar', 'cleanser', 'micellar', 'tube'].map((t) => `
                  <option value="${t}" ${editingProduct?.container_type === t ? 'selected' : ''}>${t}</option>
                `).join('')}
              </select>
            </div>
          </div>
          <div class="form-group">
            <label>Enfoque de uso</label>
            <input type="text" id="ap-target" class="input-control" value="${escapeHtml(editingProduct?.target_skin || 'Uso diario')}">
          </div>
          <div class="form-group">
            <label>Descripción clara del producto</label>
            <textarea id="ap-desc" rows="3" class="textarea-control" required>${escapeHtml(editingProduct?.description || '')}</textarea>
          </div>
          <div style="display:flex;gap:16px;align-items:center;margin-bottom:14px;font-size:0.84rem;">
            <label><input type="checkbox" id="ap-active" ${editingProduct?.active !== 0 ? 'checked' : ''}> Activo en catálogo</label>
            <label><input type="checkbox" id="ap-featured" ${editingProduct?.featured ? 'checked' : ''}> Destacado en Inicio</label>
          </div>
          <div style="display:flex;gap:10px;">
            <button type="submit" class="btn btn-primary btn-sm">Guardar cambios</button>
            <button type="button" class="btn btn-nude btn-sm" id="admin-cancel-prod">Cancelar</button>
          </div>
        </form>
      </div>

      <div class="data-table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Producto</th>
              <th>Marca</th>
              <th>Categoría</th>
              <th>Precio</th>
              <th>Stock</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            ${products.map((p) => `
              <tr>
                <td><strong>${escapeHtml(p.name)}</strong><div style="font-size:0.74rem;color:var(--text-muted);">${escapeHtml(p.presentation)}</div></td>
                <td>${escapeHtml(p.brand)}</td>
                <td>${escapeHtml(p.category_name)}</td>
                <td>${formatMXN(p.price)}</td>
                <td>${p.stock} u.</td>
                <td><span class="stock-badge ${p.active ? 'stock-ok' : 'stock-out'}">${p.active ? 'Activo' : 'Inactivo'}</span></td>
                <td>
                  <button class="btn btn-secondary btn-sm" data-edit-prod="${p.id}">Editar</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;

    document.getElementById('admin-new-prod-btn').addEventListener('click', () => {
      editingProduct = { active: 1, featured: 0, container_type: 'dropper', stock: 10 };
      renderProductos(content);
    });

    document.getElementById('admin-cancel-prod')?.addEventListener('click', () => {
      editingProduct = null;
      renderProductos(content);
    });

    content.querySelectorAll('[data-edit-prod]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.editProd);
        editingProduct = products.find((p) => p.id === id);
        renderProductos(content);
      });
    });

    document.getElementById('admin-prod-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const payload = {
        name: document.getElementById('ap-name').value.trim(),
        brand: document.getElementById('ap-brand').value.trim(),
        category_id: Number(document.getElementById('ap-category').value),
        price: Number(document.getElementById('ap-price').value),
        presentation: document.getElementById('ap-pres').value.trim(),
        stock: Number(document.getElementById('ap-stock').value),
        key_ingredient: document.getElementById('ap-ing').value.trim(),
        container_type: document.getElementById('ap-container').value,
        target_skin: document.getElementById('ap-target').value.trim(),
        description: document.getElementById('ap-desc').value.trim(),
        active: document.getElementById('ap-active').checked,
        featured: document.getElementById('ap-featured').checked
      };

      try {
        if (editingProduct?.id) {
          await api.adminUpdateProduct(editingProduct.id, payload);
          showToast('Producto actualizado. El catálogo ya refleja el cambio.');
        } else {
          await api.adminCreateProduct(payload);
          showToast('Nuevo producto agregado al catálogo.');
        }
        editingProduct = null;
        await renderProductos(content);
      } catch (err) {
        showToast(err.message, true);
      }
    });
  }

  async function renderCategorias(content) {
    const { categories } = await api.getCategories();
    content.innerHTML = `
      <h2 style="font-size:1.7rem;color:var(--brand-primary);margin-bottom:16px;">Categorías del catálogo</h2>
      <div class="data-table-wrap">
        <table class="data-table">
          <thead><tr><th>Paso</th><th>Bloque</th><th>Categoría</th><th>Descripción</th><th>Productos activos</th></tr></thead>
          <tbody>
            ${categories.map((c) => `
              <tr>
                <td><span class="step-num">${escapeHtml(c.step_number)}</span></td>
                <td>${escapeHtml(c.macro_step)}</td>
                <td><strong>${escapeHtml(c.name)}</strong></td>
                <td>${escapeHtml(c.description)}</td>
                <td>${c.product_count}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  async function renderInventario(content) {
    const [{ products }, { movements }] = await Promise.all([api.adminProducts(), api.adminInventoryMovements()]);
    content.innerHTML = `
      <h2 style="font-size:1.7rem;color:var(--brand-primary);margin-bottom:16px;">Control de inventario</h2>
      <div class="data-table-wrap" style="margin-bottom:26px;">
        <table class="data-table">
          <thead><tr><th>Producto</th><th>Marca</th><th>Existencias actuales</th><th>Actualizar stock</th></tr></thead>
          <tbody>
            ${products.map((p) => `
              <tr>
                <td><strong>${escapeHtml(p.name)}</strong></td>
                <td>${escapeHtml(p.brand)}</td>
                <td><span class="stock-badge ${p.stock <= 0 ? 'stock-out' : p.stock <= 5 ? 'stock-low' : 'stock-ok'}">${p.stock} u.</span></td>
                <td>
                  <div style="display:flex;gap:8px;align-items:center;">
                    <input type="number" min="0" value="${p.stock}" class="input-control" style="width:90px;padding:6px 10px;" id="inv-input-${p.id}">
                    <button class="btn btn-primary btn-sm" data-save-inv="${p.id}">Guardar</button>
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>

      <h3 style="font-size:1.1rem;color:var(--brand-primary);margin-bottom:10px;">Movimientos recientes de inventario</h3>
      <div class="data-table-wrap">
        <table class="data-table">
          <thead><tr><th>Fecha</th><th>Producto</th><th>Cambio</th><th>Stock anterior → nuevo</th><th>Motivo</th></tr></thead>
          <tbody>
            ${movements.length === 0
              ? '<tr><td colspan="5" style="color:var(--text-muted);">Sin movimientos registrados aún.</td></tr>'
              : movements.map((m) => `
                <tr>
                  <td>${escapeHtml(m.created_at)}</td>
                  <td>${escapeHtml(m.product_name)}</td>
                  <td><strong>${m.change_amount > 0 ? `+${m.change_amount}` : m.change_amount}</strong></td>
                  <td>${m.previous_stock} → ${m.new_stock}</td>
                  <td>${escapeHtml(m.reason)}</td>
                </tr>
              `).join('')}
          </tbody>
        </table>
      </div>
    `;

    content.querySelectorAll('[data-save-inv]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = Number(btn.dataset.saveInv);
        const stock = Number(document.getElementById(`inv-input-${id}`).value);
        try {
          await api.adminUpdateInventory(id, { stock, reason: 'Actualización desde módulo de inventario' });
          showToast('Disponibilidad actualizada correctamente.');
          await renderInventario(content);
        } catch (err) {
          showToast(err.message, true);
        }
      });
    });
  }

  async function renderPedidos(content) {
    const { orders } = await api.adminOrders();
    const statuses = ['Pendiente', 'Confirmado', 'En preparación', 'Enviado', 'Entregado', 'Cancelado'];
    content.innerHTML = `
      <h2 style="font-size:1.7rem;color:var(--brand-primary);margin-bottom:16px;">Gestión de pedidos (${orders.length})</h2>
      <div class="data-table-wrap">
        <table class="data-table">
          <thead><tr><th>Código</th><th>Cliente</th><th>Artículos</th><th>Total</th><th>Pago</th><th>Estado</th></tr></thead>
          <tbody>
            ${orders.map((o) => `
              <tr>
                <td><strong>${escapeHtml(o.order_code)}</strong><div style="font-size:0.74rem;color:var(--text-muted);">${escapeHtml(o.created_at)}</div></td>
                <td>${escapeHtml(o.customer_name)}<div style="font-size:0.74rem;color:var(--text-muted);">${escapeHtml(o.city_state)}</div></td>
                <td>${(o.items || []).map((i) => `${i.quantity}× ${escapeHtml(i.product_name)}`).join('<br>')}</td>
                <td><strong>${formatMXN(o.total)}</strong></td>
                <td style="font-size:0.76rem;color:var(--text-muted);">${escapeHtml(o.payment_status)}</td>
                <td>
                  <select class="select-control" data-order-status="${o.id}" style="padding:6px 10px;font-size:0.8rem;">
                    ${statuses.map((s) => `<option value="${s}" ${o.status === s ? 'selected' : ''}>${s}</option>`).join('')}
                  </select>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;

    content.querySelectorAll('[data-order-status]').forEach((sel) => {
      sel.addEventListener('change', async () => {
        const id = Number(sel.dataset.orderStatus);
        try {
          await api.adminUpdateOrderStatus(id, sel.value);
          showToast(`Estado actualizado a "${sel.value}".`);
        } catch (err) {
          showToast(err.message, true);
        }
      });
    });
  }

  async function renderUsuarios(content) {
    const { users } = await api.adminUsers();
    content.innerHTML = `
      <h2 style="font-size:1.7rem;color:var(--brand-primary);margin-bottom:16px;">Usuarios y permisos (${users.length})</h2>
      <div class="data-table-wrap">
        <table class="data-table">
          <thead><tr><th>Nombre</th><th>Correo</th><th>Pedidos</th><th>Rol de acceso</th></tr></thead>
          <tbody>
            ${users.map((u) => `
              <tr>
                <td><strong>${escapeHtml(u.name)}</strong></td>
                <td>${escapeHtml(u.email)}</td>
                <td>${u.order_count}</td>
                <td>
                  <select class="select-control" data-user-role="${u.id}" style="padding:6px 10px;font-size:0.8rem;" ${u.id === store.user.id ? 'disabled' : ''}>
                    <option value="cliente" ${u.role === 'cliente' ? 'selected' : ''}>cliente</option>
                    <option value="admin" ${u.role === 'admin' ? 'selected' : ''}>admin</option>
                  </select>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;

    content.querySelectorAll('[data-user-role]').forEach((sel) => {
      sel.addEventListener('change', async () => {
        try {
          await api.adminUpdateUserRole(Number(sel.dataset.userRole), sel.value);
          showToast('Permisos de usuario actualizados.');
        } catch (err) {
          showToast(err.message, true);
          renderUsuarios(content);
        }
      });
    });
  }

  async function renderPromociones(content) {
    const { promotions } = await api.adminPromotions();
    content.innerHTML = `
      <h2 style="font-size:1.7rem;color:var(--brand-primary);margin-bottom:16px;">Promociones y cupones</h2>
      <form id="admin-promo-form" style="display:flex;flex-wrap:wrap;gap:10px;align-items:end;background:var(--brand-beige);padding:16px;border-radius:12px;margin-bottom:20px;">
        <div class="form-group" style="margin:0;">
          <label>Código</label>
          <input type="text" id="promo-new-code" class="input-control" placeholder="EJ. VERANO15" required>
        </div>
        <div class="form-group" style="margin:0;flex:1;min-width:200px;">
          <label>Descripción</label>
          <input type="text" id="promo-new-desc" class="input-control" placeholder="Descripción breve de la promoción" required>
        </div>
        <div class="form-group" style="margin:0;">
          <label>% Descuento</label>
          <input type="number" min="1" max="90" id="promo-new-pct" class="input-control" style="width:100px;" required value="10">
        </div>
        <button type="submit" class="btn btn-primary btn-sm">Crear cupón</button>
      </form>

      <div class="data-table-wrap">
        <table class="data-table">
          <thead><tr><th>Código</th><th>Descripción</th><th>Descuento</th><th>Estado</th><th>Acción</th></tr></thead>
          <tbody>
            ${promotions.map((p) => `
              <tr>
                <td><strong>${escapeHtml(p.code)}</strong></td>
                <td>${escapeHtml(p.description)}</td>
                <td>${p.discount_percent}%</td>
                <td><span class="stock-badge ${p.active ? 'stock-ok' : 'stock-out'}">${p.active ? 'Activo' : 'Inactivo'}</span></td>
                <td>
                  <button class="btn btn-secondary btn-sm" data-toggle-promo="${p.id}" data-active="${p.active ? 1 : 0}">
                    ${p.active ? 'Desactivar' : 'Activar'}
                  </button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;

    document.getElementById('admin-promo-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api.adminCreatePromotion({
          code: document.getElementById('promo-new-code').value,
          description: document.getElementById('promo-new-desc').value,
          discount_percent: Number(document.getElementById('promo-new-pct').value)
        });
        showToast('Cupón creado correctamente.');
        renderPromociones(content);
      } catch (err) {
        showToast(err.message, true);
      }
    });

    content.querySelectorAll('[data-toggle-promo]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = Number(btn.dataset.togglePromo);
        const currentlyActive = btn.dataset.active === '1';
        await api.adminTogglePromotion(id, !currentlyActive);
        showToast('Estado del cupón actualizado.');
        renderPromociones(content);
      });
    });
  }

  async function renderMensajes(content) {
    const { messages } = await api.adminMessages();
    content.innerHTML = `
      <h2 style="font-size:1.7rem;color:var(--brand-primary);margin-bottom:16px;">Mensajes de contacto (${messages.length})</h2>
      ${messages.length === 0
        ? '<p style="font-size:0.88rem;color:var(--text-muted);">No hay mensajes de contacto todavía.</p>'
        : `<div style="display:flex;flex-direction:column;gap:12px;">
          ${messages.map((m) => `
            <div style="border:1px solid var(--border-light);border-radius:10px;padding:14px 16px;background:var(--brand-beige);">
              <div style="display:flex;justify-content:space-between;font-size:0.82rem;margin-bottom:4px;">
                <strong>${escapeHtml(m.name)} (${escapeHtml(m.email)})</strong>
                <span style="color:var(--text-muted);">${escapeHtml(m.created_at)}</span>
              </div>
              <div style="font-weight:600;font-size:0.88rem;color:var(--brand-primary);margin-bottom:4px;">${escapeHtml(m.subject)}</div>
              <p style="font-size:0.84rem;color:var(--text-secondary);">${escapeHtml(m.message)}</p>
            </div>
          `).join('')}
        </div>`}
    `;
  }

  await renderTab();
}
