import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createAppServer } from '../server.js';

function tmpDbPath() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'yuskin-test-'));
  return path.join(dir, 'test.db');
}

async function startTestServer() {
  const dbPath = tmpDbPath();
  const { server, db } = createAppServer(dbPath);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  const baseUrl = `http://127.0.0.1:${addr.port}`;
  return { server, db, baseUrl };
}

test('YU Skin full API & security verification', async (t) => {
  const { server, db, baseUrl } = await startTestServer();
  t.after(() => {
    server.close();
    db.close();
  });

  await t.test('Catalog loads 20 initial products and 7 categories', async () => {
    const catRes = await fetch(`${baseUrl}/api/categories`);
    assert.equal(catRes.status, 200);
    const { categories } = await catRes.json();
    assert.equal(categories.length, 7);

    const prodRes = await fetch(`${baseUrl}/api/products`);
    assert.equal(prodRes.status, 200);
    const { products } = await prodRes.json();
    assert.equal(products.length, 20);
  });

  await t.test('Register validates email and stores hashed password (not plaintext)', async () => {
    const badRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Prueba', email: 'correo-invalido', password: 'Password123' })
    });
    assert.equal(badRes.status, 400);

    const okRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Usuario Prueba', email: 'prueba@yuskin.mx', password: 'Password123' })
    });
    assert.equal(okRes.status, 201);
    const { user } = await okRes.json();
    assert.equal(user.role, 'cliente');

    const dbRow = db.prepare('SELECT password_hash FROM users WHERE email = ?').get('prueba@yuskin.mx');
    assert.ok(dbRow.password_hash.includes(':'));
    assert.notEqual(dbRow.password_hash, 'Password123');
  });

  await t.test('Client role cannot access admin endpoints (403 Forbidden)', async () => {
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'andrea.demo@yuskin.mx', password: 'Cliente2026!' })
    });
    assert.equal(loginRes.status, 200);
    const cookie = loginRes.headers.get('set-cookie').split(';')[0];

    const adminRes = await fetch(`${baseUrl}/api/admin/summary`, {
      headers: { Cookie: cookie }
    });
    assert.equal(adminRes.status, 403);

    const adminEditRes = await fetch(`${baseUrl}/api/admin/products/1`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ price: 1 })
    });
    assert.equal(adminEditRes.status, 403);
  });

  await t.test('Customer order computes totals, applies promo, decrements stock, and marks payment ready', async () => {
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'andrea.demo@yuskin.mx', password: 'Cliente2026!' })
    });
    const cookie = loginRes.headers.get('set-cookie').split(';')[0];

    const beforeProd = db.prepare('SELECT price, stock FROM products WHERE id = 1').get();
    const orderRes = await fetch(`${baseUrl}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({
        customerName: 'Andrea Demo',
        customerEmail: 'andrea.demo@yuskin.mx',
        shippingAddress: 'Calle Ficticia 10',
        cityState: 'Estado de México',
        promoCode: 'YUSKIN10',
        items: [{ productId: 1, quantity: 2 }]
      })
    });
    assert.equal(orderRes.status, 201);
    const { order } = await orderRes.json();

    const expectedSubtotal = Number((beforeProd.price * 2).toFixed(2));
    const expectedDiscount = Number(((expectedSubtotal * 10) / 100).toFixed(2));
    const afterDiscount = expectedSubtotal - expectedDiscount;
    const expectedShipping = afterDiscount >= 899 ? 0 : 99;
    const expectedTotal = Number((afterDiscount + expectedShipping).toFixed(2));

    assert.equal(order.subtotal, expectedSubtotal);
    assert.equal(order.discount, expectedDiscount);
    assert.equal(order.total, expectedTotal);
    assert.equal(order.payment_status, 'Preparado para integración');

    const afterProd = db.prepare('SELECT stock FROM products WHERE id = 1').get();
    assert.equal(afterProd.stock, beforeProd.stock - 2);
  });

  await t.test('Admin can edit product and change is immediately reflected in public catalog', async () => {
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@yuskin.mx', password: 'AdminYuSkin2026!' })
    });
    assert.equal(loginRes.status, 200);
    const cookie = loginRes.headers.get('set-cookie').split(';')[0];

    const updateRes = await fetch(`${baseUrl}/api/admin/products/1`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ price: 499.5, stock: 25 })
    });
    assert.equal(updateRes.status, 200);

    const publicProdRes = await fetch(`${baseUrl}/api/products/1`);
    assert.equal(publicProdRes.status, 200);
    const { product } = await publicProdRes.json();
    assert.equal(product.price, 499.5);
    assert.equal(product.stock, 25);
  });
});
