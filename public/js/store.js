// Estado global ligero de la tienda YU Skin

const CART_KEY = 'yuskin_cart_v1';

function loadCart() {
  try {
    const raw = localStorage.getItem(CART_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export const store = {
  user: null,
  categories: [],
  favoriteIds: new Set(),
  cart: loadCart(),
  catalogFilters: {
    category: '',
    step: '',
    brand: '',
    search: '',
    sort: 'featured'
  },

  saveCart() {
    localStorage.setItem(CART_KEY, JSON.stringify(this.cart));
    window.dispatchEvent(new CustomEvent('yuskin:cart-updated'));
  },

  addToCart(product, quantity = 1) {
    if (product.stock <= 0) return false;
    const existing = this.cart.find((item) => item.productId === product.id);
    if (existing) {
      const nextQty = Math.min(product.stock, existing.quantity + quantity);
      existing.quantity = nextQty;
      existing.price = product.price;
      existing.stock = product.stock;
      existing.name = product.name;
      existing.brand = product.brand;
    } else {
      this.cart.push({
        productId: product.id,
        name: product.name,
        brand: product.brand,
        price: product.price,
        presentation: product.presentation,
        container_type: product.container_type,
        accent_color: product.accent_color,
        stock: product.stock,
        quantity: Math.min(product.stock, quantity)
      });
    }
    this.saveCart();
    return true;
  },

  updateCartQty(productId, delta) {
    const item = this.cart.find((i) => i.productId === productId);
    if (!item) return;
    const next = item.quantity + delta;
    if (next <= 0) {
      this.cart = this.cart.filter((i) => i.productId !== productId);
    } else {
      item.quantity = Math.min(item.stock || 99, next);
    }
    this.saveCart();
  },

  removeFromCart(productId) {
    this.cart = this.cart.filter((i) => i.productId !== productId);
    this.saveCart();
  },

  clearCart() {
    this.cart = [];
    this.saveCart();
  },

  cartCount() {
    return this.cart.reduce((sum, i) => sum + i.quantity, 0);
  },

  cartSubtotal() {
    return this.cart.reduce((sum, i) => sum + i.price * i.quantity, 0);
  }
};

export function formatMXN(value) {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN'
  }).format(Number(value || 0));
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function showToast(message, isError = false) {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const el = document.createElement('div');
  el.className = `toast ${isError ? 'error' : ''}`;
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => el.remove(), 3500);
}
