// Cliente HTTP centralizado para comunicarse con la API REST de YU Skin

async function request(url, options = {}) {
  const config = {
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    ...options
  };
  if (config.body && typeof config.body !== 'string') {
    config.body = JSON.stringify(config.body);
  }
  const response = await fetch(url, config);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(data.error || 'Ocurrió un error al comunicarse con el servidor.');
    err.status = response.status;
    throw err;
  }
  return data;
}

export const api = {
  health: () => request('/api/health'),
  getCategories: () => request('/api/categories'),
  getProducts: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, v);
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request(`/api/products${suffix}`);
  },
  getProduct: (id) => request(`/api/products/${id}`),
  validatePromo: (code) => request(`/api/promotions/validate?code=${encodeURIComponent(code)}`),
  sendContact: (payload) => request('/api/contact', { method: 'POST', body: payload }),

  // Auth
  me: () => request('/api/auth/me'),
  login: (payload) => request('/api/auth/login', { method: 'POST', body: payload }),
  register: (payload) => request('/api/auth/register', { method: 'POST', body: payload }),
  logout: () => request('/api/auth/logout', { method: 'POST' }),

  // Customer
  getFavorites: () => request('/api/favorites'),
  toggleFavorite: (productId) => request('/api/favorites/toggle', { method: 'POST', body: { productId } }),
  addReview: (productId, payload) => request(`/api/products/${productId}/reviews`, { method: 'POST', body: payload }),
  getOrders: () => request('/api/orders'),
  createOrder: (payload) => request('/api/orders', { method: 'POST', body: payload }),

  // Admin
  adminSummary: () => request('/api/admin/summary'),
  adminProducts: () => request('/api/admin/products'),
  adminCreateProduct: (payload) => request('/api/admin/products', { method: 'POST', body: payload }),
  adminUpdateProduct: (id, payload) => request(`/api/admin/products/${id}`, { method: 'PUT', body: payload }),
  adminUpdateInventory: (id, payload) => request(`/api/admin/inventory/${id}`, { method: 'PATCH', body: payload }),
  adminInventoryMovements: () => request('/api/admin/inventory/movements'),
  adminOrders: () => request('/api/admin/orders'),
  adminUpdateOrderStatus: (id, status) => request(`/api/admin/orders/${id}/status`, { method: 'PATCH', body: { status } }),
  adminUsers: () => request('/api/admin/users'),
  adminUpdateUserRole: (id, role) => request(`/api/admin/users/${id}/role`, { method: 'PATCH', body: { role } }),
  adminPromotions: () => request('/api/admin/promotions'),
  adminCreatePromotion: (payload) => request('/api/admin/promotions', { method: 'POST', body: payload }),
  adminTogglePromotion: (id, active) => request(`/api/admin/promotions/${id}`, { method: 'PATCH', body: { active } }),
  adminMessages: () => request('/api/admin/messages')
};
