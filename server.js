import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { URL, fileURLToPath } from 'node:url';
import { initDatabase } from './db.js';
import {
  clearSessionCookie,
  getSessionUser,
  hashPassword,
  isValidEmail,
  setSessionCookie,
  signSessionToken,
  verifyPassword
} from './auth.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PUBLIC_DIR = path.join(__dirname, 'public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon'
};

function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1024 * 1024) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
      }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('INVALID_JSON'));
      }
    });
    req.on('error', reject);
  });
}

function requireAuth(req, res, db) {
  const user = getSessionUser(req, db);
  if (!user) {
    sendJson(res, 401, { error: 'Debes iniciar sesión para realizar esta operación.' });
    return null;
  }
  return user;
}

function requireAdmin(req, res, db) {
  const user = requireAuth(req, res, db);
  if (!user) return null;
  if (user.role !== 'admin') {
    sendJson(res, 403, { error: 'Acceso denegado: se requieren permisos de administrador.' });
    return null;
  }
  return user;
}

export function createAppServer(dbPath) {
  const db = initDatabase(dbPath);

  const server = http.createServer(async (req, res) => {
    const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const pathname = parsedUrl.pathname;
    const method = req.method;

    try {
      // --- PUBLIC API ---
      if (method === 'GET' && pathname === '/api/health') {
        return sendJson(res, 200, {
          status: 'ok',
          brand: 'YU Skin',
          stack: {
            runtime: `Node.js ${process.version}`,
            database: 'SQLite (node:sqlite)',
            paymentModule: 'Preparado para integración (sin cobros reales activos)'
          }
        });
      }

      if (method === 'GET' && pathname === '/api/categories') {
        const categories = db.prepare(`
          SELECT c.*, COUNT(p.id) AS product_count
          FROM categories c
          LEFT JOIN products p ON p.category_id = c.id AND p.active = 1
          GROUP BY c.id
          ORDER BY c.step_number ASC, c.id ASC
        `).all();
        return sendJson(res, 200, { categories });
      }

      if (method === 'GET' && pathname === '/api/products') {
        const categorySlug = parsedUrl.searchParams.get('category') || '';
        const macroStep = parsedUrl.searchParams.get('step') || '';
        const brand = parsedUrl.searchParams.get('brand') || '';
        const search = (parsedUrl.searchParams.get('search') || '').trim().toLowerCase();
        const featured = parsedUrl.searchParams.get('featured');
        const sort = parsedUrl.searchParams.get('sort') || 'featured';

        let sql = `
          SELECT p.*, c.slug AS category_slug, c.name AS category_name, c.macro_step, c.step_number,
                 COALESCE((SELECT AVG(r.rating) FROM reviews r WHERE r.product_id = p.id), 0) AS avg_rating,
                 COALESCE((SELECT COUNT(*) FROM reviews r WHERE r.product_id = p.id), 0) AS review_count
          FROM products p
          JOIN categories c ON p.category_id = c.id
          WHERE p.active = 1
        `;
        const params = [];

        if (categorySlug) {
          sql += ' AND c.slug = ?';
          params.push(categorySlug);
        }
        if (macroStep) {
          sql += ' AND c.macro_step = ?';
          params.push(macroStep);
        }
        if (brand) {
          sql += ' AND p.brand = ?';
          params.push(brand);
        }
        if (featured === '1') {
          sql += ' AND p.featured = 1';
        }
        if (search) {
          sql += ' AND (LOWER(p.name) LIKE ? OR LOWER(p.brand) LIKE ? OR LOWER(p.description) LIKE ? OR LOWER(p.key_ingredient) LIKE ?)';
          const pattern = `%${search}%`;
          params.push(pattern, pattern, pattern, pattern);
        }

        if (sort === 'price_asc') sql += ' ORDER BY p.price ASC';
        else if (sort === 'price_desc') sql += ' ORDER BY p.price DESC';
        else if (sort === 'name_asc') sql += ' ORDER BY p.name ASC';
        else sql += ' ORDER BY p.featured DESC, p.id ASC';

        const products = db.prepare(sql).all(...params);
        const brands = db.prepare('SELECT DISTINCT brand FROM products WHERE active = 1 ORDER BY brand ASC').all().map((b) => b.brand);
        return sendJson(res, 200, { products, brands });
      }

      const productDetailMatch = pathname.match(/^\/api\/products\/(\d+)$/);
      if (method === 'GET' && productDetailMatch) {
        const id = Number(productDetailMatch[1]);
        const product = db.prepare(`
          SELECT p.*, c.slug AS category_slug, c.name AS category_name, c.macro_step, c.step_number
          FROM products p
          JOIN categories c ON p.category_id = c.id
          WHERE p.id = ? AND p.active = 1
        `).get(id);
        if (!product) return sendJson(res, 404, { error: 'Producto no encontrado.' });
        const reviews = db.prepare(`
          SELECT id, author_name, rating, comment, created_at
          FROM reviews WHERE product_id = ? ORDER BY id DESC
        `).all(id);
        return sendJson(res, 200, { product, reviews });
      }

      if (method === 'GET' && pathname === '/api/promotions/validate') {
        const code = (parsedUrl.searchParams.get('code') || '').trim().toUpperCase();
        if (!code) return sendJson(res, 400, { error: 'Ingresa un código promocional.' });
        const promo = db.prepare('SELECT id, code, description, discount_percent FROM promotions WHERE UPPER(code) = ? AND active = 1').get(code);
        if (!promo) return sendJson(res, 404, { error: 'El código promocional no existe o no está activo.' });
        return sendJson(res, 200, { promotion: promo });
      }

      if (method === 'POST' && pathname === '/api/contact') {
        const body = await readJsonBody(req);
        const name = String(body.name || '').trim();
        const email = String(body.email || '').trim();
        const subject = String(body.subject || '').trim();
        const message = String(body.message || '').trim();

        if (!name || !email || !subject || !message) {
          return sendJson(res, 400, { error: 'Completa todos los campos del formulario de contacto.' });
        }
        if (!isValidEmail(email)) {
          return sendJson(res, 400, { error: 'El formato del correo electrónico no es válido.' });
        }
        db.prepare('INSERT INTO contact_messages (name, email, subject, message) VALUES (?, ?, ?, ?)').run(
          name, email, subject, message
        );
        return sendJson(res, 201, { ok: true, message: 'Mensaje recibido correctamente. Te responderemos pronto.' });
      }

      // --- AUTHENTICATION API ---
      if (method === 'POST' && pathname === '/api/auth/register') {
        const body = await readJsonBody(req);
        const name = String(body.name || '').trim();
        const email = String(body.email || '').trim().toLowerCase();
        const password = String(body.password || '');
        const phone = String(body.phone || '').trim();
        const address = String(body.address || '').trim();

        if (!name || !email || !password) {
          return sendJson(res, 400, { error: 'Nombre, correo electrónico y contraseña son obligatorios.' });
        }
        if (!isValidEmail(email)) {
          return sendJson(res, 400, { error: 'El formato del correo electrónico no es válido.' });
        }
        if (password.length < 6) {
          return sendJson(res, 400, { error: 'La contraseña debe tener al menos 6 caracteres.' });
        }

        const existing = db.prepare('SELECT id FROM users WHERE LOWER(email) = ?').get(email);
        if (existing) {
          return sendJson(res, 409, { error: 'Ya existe una cuenta registrada con ese correo electrónico.' });
        }

        const result = db.prepare(`
          INSERT INTO users (name, email, password_hash, role, phone, address)
          VALUES (?, ?, ?, 'cliente', ?, ?)
        `).run(name, email, hashPassword(password), phone, address);

        const user = db.prepare('SELECT id, name, email, role, phone, address, created_at FROM users WHERE id = ?').get(Number(result.lastInsertRowid));
        const token = signSessionToken({ userId: user.id, role: user.role });
        setSessionCookie(res, token);
        return sendJson(res, 201, { user });
      }

      if (method === 'POST' && pathname === '/api/auth/login') {
        const body = await readJsonBody(req);
        const email = String(body.email || '').trim().toLowerCase();
        const password = String(body.password || '');

        if (!email || !password) {
          return sendJson(res, 400, { error: 'Ingresa correo electrónico y contraseña.' });
        }
        if (!isValidEmail(email)) {
          return sendJson(res, 400, { error: 'El formato del correo electrónico no es válido.' });
        }

        const found = db.prepare('SELECT * FROM users WHERE LOWER(email) = ?').get(email);
        if (!found || !verifyPassword(password, found.password_hash)) {
          return sendJson(res, 401, { error: 'Correo electrónico o contraseña incorrectos.' });
        }

        const token = signSessionToken({ userId: found.id, role: found.role });
        setSessionCookie(res, token);
        return sendJson(res, 200, {
          user: {
            id: found.id,
            name: found.name,
            email: found.email,
            role: found.role,
            phone: found.phone,
            address: found.address,
            created_at: found.created_at
          }
        });
      }

      if (method === 'POST' && pathname === '/api/auth/logout') {
        clearSessionCookie(res);
        return sendJson(res, 200, { ok: true });
      }

      if (method === 'GET' && pathname === '/api/auth/me') {
        const user = getSessionUser(req, db);
        return sendJson(res, 200, { user });
      }

      // --- CUSTOMER PROTECTED API ---
      if (method === 'GET' && pathname === '/api/favorites') {
        const user = requireAuth(req, res, db);
        if (!user) return;
        const items = db.prepare(`
          SELECT p.*, c.slug AS category_slug, c.name AS category_name
          FROM favorites f
          JOIN products p ON f.product_id = p.id
          JOIN categories c ON p.category_id = c.id
          WHERE f.user_id = ? AND p.active = 1
          ORDER BY f.id DESC
        `).all(user.id);
        return sendJson(res, 200, { favorites: items });
      }

      if (method === 'POST' && pathname === '/api/favorites/toggle') {
        const user = requireAuth(req, res, db);
        if (!user) return;
        const body = await readJsonBody(req);
        const productId = Number(body.productId);
        if (!productId) return sendJson(res, 400, { error: 'Producto inválido.' });

        const exists = db.prepare('SELECT id FROM favorites WHERE user_id = ? AND product_id = ?').get(user.id, productId);
        if (exists) {
          db.prepare('DELETE FROM favorites WHERE id = ?').run(exists.id);
          return sendJson(res, 200, { saved: false });
        } else {
          const prod = db.prepare('SELECT id FROM products WHERE id = ? AND active = 1').get(productId);
          if (!prod) return sendJson(res, 404, { error: 'Producto no encontrado.' });
          db.prepare('INSERT INTO favorites (user_id, product_id) VALUES (?, ?)').run(user.id, productId);
          return sendJson(res, 200, { saved: true });
        }
      }

      const reviewMatch = pathname.match(/^\/api\/products\/(\d+)\/reviews$/);
      if (method === 'POST' && reviewMatch) {
        const user = requireAuth(req, res, db);
        if (!user) return;
        const productId = Number(reviewMatch[1]);
        const body = await readJsonBody(req);
        const rating = Number(body.rating);
        const comment = String(body.comment || '').trim();

        if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
          return sendJson(res, 400, { error: 'La calificación debe ser entre 1 y 5 estrellas.' });
        }
        if (!comment) {
          return sendJson(res, 400, { error: 'Escribe un comentario breve para tu reseña.' });
        }

        const prod = db.prepare('SELECT id FROM products WHERE id = ? AND active = 1').get(productId);
        if (!prod) return sendJson(res, 404, { error: 'Producto no encontrado.' });

        db.prepare(`
          INSERT INTO reviews (product_id, user_id, author_name, rating, comment)
          VALUES (?, ?, ?, ?, ?)
        `).run(productId, user.id, user.name, rating, comment);

        return sendJson(res, 201, { ok: true });
      }

      if (method === 'GET' && pathname === '/api/orders') {
        const user = requireAuth(req, res, db);
        if (!user) return;
        const orders = db.prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC').all(user.id);
        const getItems = db.prepare('SELECT * FROM order_items WHERE order_id = ?');
        for (const order of orders) {
          order.items = getItems.all(order.id);
        }
        return sendJson(res, 200, { orders });
      }

      if (method === 'POST' && pathname === '/api/orders') {
        const user = requireAuth(req, res, db);
        if (!user) return;
        const body = await readJsonBody(req);
        const items = Array.isArray(body.items) ? body.items : [];
        const customerName = String(body.customerName || user.name).trim();
        const customerEmail = String(body.customerEmail || user.email).trim();
        const shippingAddress = String(body.shippingAddress || '').trim();
        const cityState = String(body.cityState || '').trim();
        const promoCode = String(body.promoCode || '').trim().toUpperCase();
        const notes = String(body.notes || '').trim();

        if (items.length === 0) {
          return sendJson(res, 400, { error: 'El carrito está vacío.' });
        }
        if (!customerName || !customerEmail || !shippingAddress || !cityState) {
          return sendJson(res, 400, { error: 'Completa nombre, correo, dirección y ciudad/estado de envío.' });
        }
        if (!isValidEmail(customerEmail)) {
          return sendJson(res, 400, { error: 'El formato del correo electrónico no es válido.' });
        }

        try {
          db.exec('BEGIN IMMEDIATE');
          let subtotal = 0;
          const verifiedItems = [];

          for (const rawItem of items) {
            const productId = Number(rawItem.productId);
            const quantity = Number(rawItem.quantity);
            if (!productId || !Number.isInteger(quantity) || quantity <= 0) {
              throw new Error('VALIDATION:Cantidad de producto inválida.');
            }
            const product = db.prepare('SELECT * FROM products WHERE id = ? AND active = 1').get(productId);
            if (!product) {
              throw new Error(`VALIDATION:El producto solicitado ya no está disponible.`);
            }
            if (product.stock < quantity) {
              throw new Error(`VALIDATION:Existencias insuficientes para "${product.name}". Disponibles: ${product.stock}.`);
            }
            const lineTotal = Number((product.price * quantity).toFixed(2));
            subtotal += lineTotal;
            verifiedItems.push({ product, quantity, lineTotal });
          }

          let discount = 0;
          let appliedPromo = '';
          if (promoCode) {
            const promo = db.prepare('SELECT * FROM promotions WHERE UPPER(code) = ? AND active = 1').get(promoCode);
            if (!promo) {
              throw new Error('VALIDATION:El código promocional ingresado no es válido o expiró.');
            }
            discount = Number(((subtotal * promo.discount_percent) / 100).toFixed(2));
            appliedPromo = promo.code;
          }

          const afterDiscount = Math.max(0, subtotal - discount);
          const shippingCost = afterDiscount >= 899 ? 0 : 99;
          const total = Number((afterDiscount + shippingCost).toFixed(2));
          const orderCode = `YU-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}-${Date.now().toString().slice(-3)}`;

          const orderInsert = db.prepare(`
            INSERT INTO orders (
              order_code, user_id, customer_name, customer_email, shipping_address,
              city_state, subtotal, discount, shipping_cost, total, promo_code,
              status, payment_status, notes
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pendiente', 'Preparado para integración', ?)
          `).run(
            orderCode, user.id, customerName, customerEmail, shippingAddress,
            cityState, subtotal, discount, shippingCost, total, appliedPromo, notes
          );

          const orderId = Number(orderInsert.lastInsertRowid);
          const insertOrderItem = db.prepare(`
            INSERT INTO order_items (order_id, product_id, product_name, brand, unit_price, quantity, line_total)
            VALUES (?, ?, ?, ?, ?, ?, ?)
          `);
          const updateStock = db.prepare("UPDATE products SET stock = ?, updated_at = datetime('now') WHERE id = ?");
          const logMove = db.prepare(`
            INSERT INTO inventory_movements (product_id, change_amount, previous_stock, new_stock, reason, user_id)
            VALUES (?, ?, ?, ?, ?, ?)
          `);

          for (const entry of verifiedItems) {
            insertOrderItem.run(
              orderId,
              entry.product.id,
              entry.product.name,
              entry.product.brand,
              entry.product.price,
              entry.quantity,
              entry.lineTotal
            );
            const newStock = entry.product.stock - entry.quantity;
            updateStock.run(newStock, entry.product.id);
            logMove.run(entry.product.id, -entry.quantity, entry.product.stock, newStock, `Pedido ${orderCode}`, user.id);
          }

          db.exec('COMMIT');
          const createdOrder = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
          createdOrder.items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(orderId);
          return sendJson(res, 201, { order: createdOrder });
        } catch (err) {
          db.exec('ROLLBACK');
          if (err.message && err.message.startsWith('VALIDATION:')) {
            return sendJson(res, 400, { error: err.message.replace('VALIDATION:', '') });
          }
          throw err;
        }
      }

      // --- ADMIN PROTECTED API ---
      if (method === 'GET' && pathname === '/api/admin/summary') {
        const admin = requireAdmin(req, res, db);
        if (!admin) return;
        const stats = {
          totalProducts: db.prepare('SELECT COUNT(*) AS c FROM products').get().c,
          activeProducts: db.prepare('SELECT COUNT(*) AS c FROM products WHERE active = 1').get().c,
          lowStockCount: db.prepare('SELECT COUNT(*) AS c FROM products WHERE stock <= 5 AND active = 1').get().c,
          totalOrders: db.prepare('SELECT COUNT(*) AS c FROM orders').get().c,
          pendingOrders: db.prepare("SELECT COUNT(*) AS c FROM orders WHERE status IN ('Pendiente', 'Confirmado', 'En preparación')").get().c,
          totalUsers: db.prepare('SELECT COUNT(*) AS c FROM users').get().c,
          totalRevenue: db.prepare("SELECT COALESCE(SUM(total), 0) AS s FROM orders WHERE status != 'Cancelado'").get().s
        };
        const lowStockProducts = db.prepare(`
          SELECT id, name, brand, stock, active FROM products WHERE stock <= 10 ORDER BY stock ASC LIMIT 8
        `).all();
        const recentOrders = db.prepare('SELECT * FROM orders ORDER BY id DESC LIMIT 6').all();
        return sendJson(res, 200, { stats, lowStockProducts, recentOrders });
      }

      if (method === 'GET' && pathname === '/api/admin/products') {
        const admin = requireAdmin(req, res, db);
        if (!admin) return;
        const products = db.prepare(`
          SELECT p.*, c.slug AS category_slug, c.name AS category_name
          FROM products p
          JOIN categories c ON p.category_id = c.id
          ORDER BY p.id DESC
        `).all();
        return sendJson(res, 200, { products });
      }

      if (method === 'POST' && pathname === '/api/admin/products') {
        const admin = requireAdmin(req, res, db);
        if (!admin) return;
        const body = await readJsonBody(req);
        const name = String(body.name || '').trim();
        const brand = String(body.brand || '').trim();
        const categoryId = Number(body.category_id);
        const price = Number(body.price);
        const presentation = String(body.presentation || '').trim();
        const keyIngredient = String(body.key_ingredient || '').trim();
        const targetSkin = String(body.target_skin || '').trim();
        const description = String(body.description || '').trim();
        const containerType = String(body.container_type || 'serum').trim();
        const accentColor = String(body.accent_color || '#9C6857').trim();
        const stock = Number(body.stock ?? 0);
        const featured = body.featured ? 1 : 0;

        if (!name || !brand || !categoryId || Number.isNaN(price) || price < 0 || !description) {
          return sendJson(res, 400, { error: 'Nombre, marca, categoría, precio válido y descripción son obligatorios.' });
        }
        if (!Number.isInteger(stock) || stock < 0) {
          return sendJson(res, 400, { error: 'Las existencias deben ser un número entero igual o mayor a 0.' });
        }

        const result = db.prepare(`
          INSERT INTO products (
            name, brand, category_id, price, presentation, key_ingredient,
            target_skin, description, container_type, accent_color, stock, active, featured
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
        `).run(
          name, brand, categoryId, price,
          presentation || 'Presentación estándar',
          keyIngredient || 'Ingredientes de cuidado facial',
          targetSkin || 'Uso diario',
          description, containerType, accentColor, stock, featured
        );

        const productId = Number(result.lastInsertRowid);
        if (stock > 0) {
          db.prepare(`
            INSERT INTO inventory_movements (product_id, change_amount, previous_stock, new_stock, reason, user_id)
            VALUES (?, ?, 0, ?, 'Alta inicial de producto', ?)
          `).run(productId, stock, stock, admin.id);
        }

        const created = db.prepare('SELECT * FROM products WHERE id = ?').get(productId);
        return sendJson(res, 201, { product: created });
      }

      const adminProdMatch = pathname.match(/^\/api\/admin\/products\/(\d+)$/);
      if (method === 'PUT' && adminProdMatch) {
        const admin = requireAdmin(req, res, db);
        if (!admin) return;
        const id = Number(adminProdMatch[1]);
        const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
        if (!existing) return sendJson(res, 404, { error: 'Producto no encontrado.' });

        const body = await readJsonBody(req);
        const name = String(body.name ?? existing.name).trim();
        const brand = String(body.brand ?? existing.brand).trim();
        const categoryId = Number(body.category_id ?? existing.category_id);
        const price = Number(body.price ?? existing.price);
        const presentation = String(body.presentation ?? existing.presentation).trim();
        const keyIngredient = String(body.key_ingredient ?? existing.key_ingredient).trim();
        const targetSkin = String(body.target_skin ?? existing.target_skin).trim();
        const description = String(body.description ?? existing.description).trim();
        const containerType = String(body.container_type ?? existing.container_type).trim();
        const stock = Number(body.stock ?? existing.stock);
        const active = body.active !== undefined ? (body.active ? 1 : 0) : existing.active;
        const featured = body.featured !== undefined ? (body.featured ? 1 : 0) : existing.featured;

        if (!name || !brand || Number.isNaN(price) || price < 0 || !Number.isInteger(stock) || stock < 0) {
          return sendJson(res, 400, { error: 'Verifica los datos ingresados del producto.' });
        }

        db.prepare(`
          UPDATE products
          SET name = ?, brand = ?, category_id = ?, price = ?, presentation = ?,
              key_ingredient = ?, target_skin = ?, description = ?, container_type = ?,
              stock = ?, active = ?, featured = ?, updated_at = datetime('now')
          WHERE id = ?
        `).run(
          name, brand, categoryId, price, presentation, keyIngredient,
          targetSkin, description, containerType, stock, active, featured, id
        );

        if (stock !== existing.stock) {
          db.prepare(`
            INSERT INTO inventory_movements (product_id, change_amount, previous_stock, new_stock, reason, user_id)
            VALUES (?, ?, ?, ?, 'Edición desde panel administrativo', ?)
          `).run(id, stock - existing.stock, existing.stock, stock, admin.id);
        }

        const updated = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
        return sendJson(res, 200, { product: updated });
      }

      const adminInvMatch = pathname.match(/^\/api\/admin\/inventory\/(\d+)$/);
      if (method === 'PATCH' && adminInvMatch) {
        const admin = requireAdmin(req, res, db);
        if (!admin) return;
        const id = Number(adminInvMatch[1]);
        const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
        if (!existing) return sendJson(res, 404, { error: 'Producto no encontrado.' });

        const body = await readJsonBody(req);
        const newStock = Number(body.stock);
        const reason = String(body.reason || 'Ajuste manual de inventario').trim();
        if (!Number.isInteger(newStock) || newStock < 0) {
          return sendJson(res, 400, { error: 'El stock debe ser un entero mayor o igual a 0.' });
        }

        db.prepare("UPDATE products SET stock = ?, updated_at = datetime('now') WHERE id = ?").run(newStock, id);
        db.prepare(`
          INSERT INTO inventory_movements (product_id, change_amount, previous_stock, new_stock, reason, user_id)
          VALUES (?, ?, ?, ?, ?, ?)
        `).run(id, newStock - existing.stock, existing.stock, newStock, reason, admin.id);

        return sendJson(res, 200, { id, stock: newStock });
      }

      if (method === 'GET' && pathname === '/api/admin/inventory/movements') {
        const admin = requireAdmin(req, res, db);
        if (!admin) return;
        const movements = db.prepare(`
          SELECT m.*, p.name AS product_name, p.brand
          FROM inventory_movements m
          JOIN products p ON m.product_id = p.id
          ORDER BY m.id DESC
          LIMIT 30
        `).all();
        return sendJson(res, 200, { movements });
      }

      if (method === 'GET' && pathname === '/api/admin/orders') {
        const admin = requireAdmin(req, res, db);
        if (!admin) return;
        const orders = db.prepare('SELECT * FROM orders ORDER BY id DESC').all();
        const getItems = db.prepare('SELECT * FROM order_items WHERE order_id = ?');
        for (const o of orders) {
          o.items = getItems.all(o.id);
        }
        return sendJson(res, 200, { orders });
      }

      const adminOrderStatusMatch = pathname.match(/^\/api\/admin\/orders\/(\d+)\/status$/);
      if (method === 'PATCH' && adminOrderStatusMatch) {
        const admin = requireAdmin(req, res, db);
        if (!admin) return;
        const id = Number(adminOrderStatusMatch[1]);
        const body = await readJsonBody(req);
        const allowed = ['Pendiente', 'Confirmado', 'En preparación', 'Enviado', 'Entregado', 'Cancelado'];
        if (!allowed.includes(body.status)) {
          return sendJson(res, 400, { error: 'Estado de pedido no válido.' });
        }
        const resUpdate = db.prepare("UPDATE orders SET status = ?, updated_at = datetime('now') WHERE id = ?").run(body.status, id);
        if (resUpdate.changes === 0) return sendJson(res, 404, { error: 'Pedido no encontrado.' });
        return sendJson(res, 200, { ok: true, status: body.status });
      }

      if (method === 'GET' && pathname === '/api/admin/users') {
        const admin = requireAdmin(req, res, db);
        if (!admin) return;
        const users = db.prepare(`
          SELECT u.id, u.name, u.email, u.role, u.phone, u.created_at,
                 COUNT(o.id) AS order_count
          FROM users u
          LEFT JOIN orders o ON o.user_id = u.id
          GROUP BY u.id
          ORDER BY u.id ASC
        `).all();
        return sendJson(res, 200, { users });
      }

      const adminUserRoleMatch = pathname.match(/^\/api\/admin\/users\/(\d+)\/role$/);
      if (method === 'PATCH' && adminUserRoleMatch) {
        const admin = requireAdmin(req, res, db);
        if (!admin) return;
        const id = Number(adminUserRoleMatch[1]);
        const body = await readJsonBody(req);
        if (!['cliente', 'admin'].includes(body.role)) {
          return sendJson(res, 400, { error: 'Rol inválido.' });
        }
        if (id === admin.id && body.role !== 'admin') {
          return sendJson(res, 400, { error: 'No puedes retirar tus propios permisos de administrador en sesión.' });
        }
        db.prepare('UPDATE users SET role = ? WHERE id = ?').run(body.role, id);
        return sendJson(res, 200, { ok: true });
      }

      if (method === 'GET' && pathname === '/api/admin/promotions') {
        const admin = requireAdmin(req, res, db);
        if (!admin) return;
        const promotions = db.prepare('SELECT * FROM promotions ORDER BY id DESC').all();
        return sendJson(res, 200, { promotions });
      }

      if (method === 'POST' && pathname === '/api/admin/promotions') {
        const admin = requireAdmin(req, res, db);
        if (!admin) return;
        const body = await readJsonBody(req);
        const code = String(body.code || '').trim().toUpperCase();
        const description = String(body.description || '').trim();
        const discountPercent = Number(body.discount_percent);
        if (!code || !description || !Number.isInteger(discountPercent) || discountPercent < 1 || discountPercent > 90) {
          return sendJson(res, 400, { error: 'Código, descripción y porcentaje (1-90) son requeridos.' });
        }
        try {
          db.prepare('INSERT INTO promotions (code, description, discount_percent, active) VALUES (?, ?, ?, 1)').run(
            code, description, discountPercent
          );
          return sendJson(res, 201, { ok: true });
        } catch {
          return sendJson(res, 409, { error: 'Ese código ya existe.' });
        }
      }

      const adminPromoMatch = pathname.match(/^\/api\/admin\/promotions\/(\d+)$/);
      if (method === 'PATCH' && adminPromoMatch) {
        const admin = requireAdmin(req, res, db);
        if (!admin) return;
        const id = Number(adminPromoMatch[1]);
        const body = await readJsonBody(req);
        db.prepare('UPDATE promotions SET active = ? WHERE id = ?').run(body.active ? 1 : 0, id);
        return sendJson(res, 200, { ok: true });
      }

      if (method === 'GET' && pathname === '/api/admin/messages') {
        const admin = requireAdmin(req, res, db);
        if (!admin) return;
        const messages = db.prepare('SELECT * FROM contact_messages ORDER BY id DESC').all();
        return sendJson(res, 200, { messages });
      }

      if (pathname.startsWith('/api/')) {
        return sendJson(res, 404, { error: 'Endpoint no encontrado.' });
      }

      // --- STATIC FILES ---
      let filePath = path.join(PUBLIC_DIR, pathname === '/' ? 'index.html' : pathname);
      if (!filePath.startsWith(PUBLIC_DIR)) {
        res.writeHead(403);
        return res.end('Forbidden');
      }

      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        filePath = path.join(PUBLIC_DIR, 'index.html');
      }

      const ext = path.extname(filePath).toLowerCase();
      const mimeType = MIME_TYPES[ext] || 'application/octet-stream';
      const content = fs.readFileSync(filePath);
      res.writeHead(200, { 'Content-Type': mimeType });
      res.end(content);
    } catch (error) {
      if (error.message === 'INVALID_JSON') {
        return sendJson(res, 400, { error: 'Cuerpo JSON inválido.' });
      }
      if (error.message === 'PAYLOAD_TOO_LARGE') {
        return sendJson(res, 413, { error: 'Solicitud demasiado grande.' });
      }
      console.error('Server error:', error);
      return sendJson(res, 500, { error: 'Error interno del servidor.' });
    }
  });

  return { server, db };
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const PORT = Number(process.env.PORT || 3000);
  const { server } = createAppServer();
  server.listen(PORT, () => {
    console.log(`YU Skin servidor activo en http://localhost:${PORT}`);
  });
}
