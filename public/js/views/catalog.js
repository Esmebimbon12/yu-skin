import { api } from '../api.js';
import { attachProductCardEvents, renderProductCard } from '../components.js';
import { escapeHtml, store } from '../store.js';

export async function renderCatalogView(container) {
  if (store.categories.length === 0) {
    const catRes = await api.getCategories();
    store.categories = catRes.categories;
  }

  container.innerHTML = `
    <section class="section-block">
      <div class="container">
        <div class="section-header">
          <div>
            <h1 class="section-title">Catálogo de cuidado facial</h1>
            <p class="section-subtitle">Explora nuestra selección multimarca de productos para limpieza, hidratación, tratamientos y protección solar</p>
          </div>
          <span class="status-pill" id="catalog-count-pill">Cargando...</span>
        </div>

        <div class="catalog-toolbar">
          <div class="filter-pills" id="catalog-category-pills">
            <button class="filter-pill ${!store.catalogFilters.category && !store.catalogFilters.step ? 'active' : ''}" data-cat="">Todos</button>
            ${store.categories.map((c) => `
              <button class="filter-pill ${store.catalogFilters.category === c.slug ? 'active' : ''}" data-cat="${c.slug}">
                ${escapeHtml(c.name)} (${c.product_count})
              </button>
            `).join('')}
          </div>

          <div class="toolbar-controls">
            <div class="toolbar-inputs">
              <input type="search" id="cat-search-input" class="input-control" placeholder="Buscar nombre, marca o ingrediente..." value="${escapeHtml(store.catalogFilters.search)}" style="min-width:240px;">
              <select id="cat-brand-select" class="select-control" aria-label="Filtrar por marca">
                <option value="">Todas las marcas</option>
              </select>
              <select id="cat-step-select" class="select-control" aria-label="Paso de rutina">
                <option value="">Todos los pasos</option>
                <option value="Limpieza" ${store.catalogFilters.step === 'Limpieza' ? 'selected' : ''}>01 · Limpieza</option>
                <option value="Hidratación" ${store.catalogFilters.step === 'Hidratación' ? 'selected' : ''}>02 · Hidratación</option>
                <option value="Tratamientos" ${store.catalogFilters.step === 'Tratamientos' ? 'selected' : ''}>03 · Tratamientos</option>
                <option value="Protección solar" ${store.catalogFilters.step === 'Protección solar' ? 'selected' : ''}>04 · Protección solar</option>
              </select>
            </div>
            <div class="toolbar-inputs">
              <select id="cat-sort-select" class="select-control" aria-label="Ordenar productos">
                <option value="featured" ${store.catalogFilters.sort === 'featured' ? 'selected' : ''}>Ordenar: Destacados</option>
                <option value="price_asc" ${store.catalogFilters.sort === 'price_asc' ? 'selected' : ''}>Precio: menor a mayor</option>
                <option value="price_desc" ${store.catalogFilters.sort === 'price_desc' ? 'selected' : ''}>Precio: mayor a menor</option>
                <option value="name_asc" ${store.catalogFilters.sort === 'name_asc' ? 'selected' : ''}>Nombre: A - Z</option>
              </select>
              <button class="btn btn-nude btn-sm" id="cat-reset-btn">Limpiar filtros</button>
            </div>
          </div>
        </div>

        <div class="product-grid" id="catalog-product-grid"></div>
      </div>
    </section>
  `;

  const grid = document.getElementById('catalog-product-grid');
  const brandSelect = document.getElementById('cat-brand-select');
  const stepSelect = document.getElementById('cat-step-select');
  const searchInput = document.getElementById('cat-search-input');
  const sortSelect = document.getElementById('cat-sort-select');
  const countPill = document.getElementById('catalog-count-pill');

  let currentProductsMap = new Map();

  async function loadAndRenderProducts() {
    grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:40px;color:var(--text-muted);">Cargando productos...</div>';
    const { products, brands } = await api.getProducts(store.catalogFilters);
    currentProductsMap = new Map(products.map((p) => [p.id, p]));

    if (brandSelect.options.length <= 1) {
      brands.forEach((b) => {
        const opt = document.createElement('option');
        opt.value = b;
        opt.textContent = b;
        if (store.catalogFilters.brand === b) opt.selected = true;
        brandSelect.appendChild(opt);
      });
    }

    countPill.textContent = `${products.length} producto${products.length === 1 ? '' : 's'}`;

    if (products.length === 0) {
      grid.innerHTML = `
        <div style="grid-column:1/-1;background:#fff;border:1px solid var(--border-light);border-radius:14px;padding:42px;text-align:center;">
          <h3 style="margin-bottom:8px;">No encontramos productos con esos filtros</h3>
          <p style="font-size:0.86rem;color:var(--text-muted);margin-bottom:16px;">Prueba con otra búsqueda o restablece los filtros del catálogo.</p>
          <button class="btn btn-primary btn-sm" id="empty-reset-btn">Ver todos los productos</button>
        </div>
      `;
      document.getElementById('empty-reset-btn')?.addEventListener('click', resetFilters);
      return;
    }

    grid.innerHTML = products.map(renderProductCard).join('');
  }

  function resetFilters() {
    store.catalogFilters = { category: '', step: '', brand: '', search: '', sort: 'featured' };
    searchInput.value = '';
    brandSelect.value = '';
    stepSelect.value = '';
    sortSelect.value = 'featured';
    document.querySelectorAll('#catalog-category-pills .filter-pill').forEach((p) => {
      p.classList.toggle('active', p.dataset.cat === '');
    });
    loadAndRenderProducts();
  }

  document.getElementById('catalog-category-pills').addEventListener('click', (e) => {
    const pill = e.target.closest('.filter-pill');
    if (!pill) return;
    store.catalogFilters.category = pill.dataset.cat;
    store.catalogFilters.step = '';
    stepSelect.value = '';
    document.querySelectorAll('#catalog-category-pills .filter-pill').forEach((p) => {
      p.classList.toggle('active', p === pill);
    });
    loadAndRenderProducts();
  });

  let searchTimer = null;
  searchInput.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      store.catalogFilters.search = searchInput.value.trim();
      loadAndRenderProducts();
    }, 220);
  });

  brandSelect.addEventListener('change', () => {
    store.catalogFilters.brand = brandSelect.value;
    loadAndRenderProducts();
  });

  stepSelect.addEventListener('change', () => {
    store.catalogFilters.step = stepSelect.value;
    if (stepSelect.value) {
      store.catalogFilters.category = '';
      document.querySelectorAll('#catalog-category-pills .filter-pill').forEach((p) => p.classList.remove('active'));
    }
    loadAndRenderProducts();
  });

  sortSelect.addEventListener('change', () => {
    store.catalogFilters.sort = sortSelect.value;
    loadAndRenderProducts();
  });

  document.getElementById('cat-reset-btn').addEventListener('click', resetFilters);

  attachProductCardEvents(grid, {
    get: (id) => currentProductsMap.get(id)
  }, loadAndRenderProducts);

  await loadAndRenderProducts();
}
