import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { hashPassword } from './auth.js';

export function initDatabase(dbPath = path.join(process.cwd(), 'data', 'yuskin.db')) {
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('cliente', 'admin')) DEFAULT 'cliente',
      phone TEXT DEFAULT '',
      address TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      macro_step TEXT NOT NULL,
      step_number TEXT NOT NULL,
      description TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      brand TEXT NOT NULL,
      category_id INTEGER NOT NULL,
      price REAL NOT NULL CHECK(price >= 0),
      presentation TEXT NOT NULL,
      key_ingredient TEXT NOT NULL,
      target_skin TEXT NOT NULL,
      description TEXT NOT NULL,
      container_type TEXT NOT NULL DEFAULT 'serum',
      accent_color TEXT NOT NULL DEFAULT '#9C6857',
      stock INTEGER NOT NULL DEFAULT 0 CHECK(stock >= 0),
      active INTEGER NOT NULL DEFAULT 1,
      featured INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (category_id) REFERENCES categories(id)
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_code TEXT NOT NULL UNIQUE,
      user_id INTEGER NOT NULL,
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      shipping_address TEXT NOT NULL,
      city_state TEXT NOT NULL,
      subtotal REAL NOT NULL,
      discount REAL NOT NULL DEFAULT 0,
      shipping_cost REAL NOT NULL DEFAULT 0,
      total REAL NOT NULL,
      promo_code TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Pendiente',
      payment_status TEXT NOT NULL DEFAULT 'Preparado para integración',
      notes TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      product_name TEXT NOT NULL,
      brand TEXT NOT NULL,
      unit_price REAL NOT NULL,
      quantity INTEGER NOT NULL CHECK(quantity > 0),
      line_total REAL NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id)
    );

    CREATE TABLE IF NOT EXISTS inventory_movements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      change_amount INTEGER NOT NULL,
      previous_stock INTEGER NOT NULL,
      new_stock INTEGER NOT NULL,
      reason TEXT NOT NULL,
      user_id INTEGER,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS favorites (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, product_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      user_id INTEGER,
      author_name TEXT NOT NULL,
      rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 5),
      comment TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS promotions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL,
      discount_percent INTEGER NOT NULL CHECK(discount_percent > 0 AND discount_percent <= 90),
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS contact_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  seedInitialData(db);
  return db;
}

function seedInitialData(db) {
  const userCount = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
  if (userCount === 0) {
    const insertUser = db.prepare(`
      INSERT INTO users (name, email, password_hash, role, phone, address)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    insertUser.run(
      'Administrador YU Skin',
      'admin@yuskin.mx',
      hashPassword('AdminYuSkin2026!'),
      'admin',
      '55 0000 0001',
      'Oficina Central YU Skin, Estado de México'
    );
    insertUser.run(
      'Andrea López (Demo)',
      'andrea.demo@yuskin.mx',
      hashPassword('Cliente2026!'),
      'cliente',
      '55 0000 0002',
      'Naucalpan de Juárez, Estado de México'
    );
  }

  const catCount = db.prepare('SELECT COUNT(*) AS count FROM categories').get().count;
  if (catCount === 0) {
    const categories = [
      ['limpiadores', 'Limpiadores', 'Limpieza', '01', 'Geles y aguas micelares para limpiar el rostro y retirar impurezas diarias.'],
      ['tonicos', 'Tónicos', 'Limpieza', '01', 'Tónicos faciales líquidos para preparar la piel después de la limpieza.'],
      ['esencias', 'Esencias', 'Hidratación', '02', 'Esencias ligeras que aportan hidratación y suavidad antes de la crema.'],
      ['cremas-hidratantes', 'Cremas hidratantes', 'Hidratación', '02', 'Fórmulas en gel y crema para mantener la hidratación y comodidad del rostro.'],
      ['serums', 'Sérums', 'Tratamientos', '03', 'Sérums concentrados para complementar las necesidades específicas de cada rutina.'],
      ['mascarillas', 'Mascarillas', 'Tratamientos', '03', 'Mascarillas prácticas de aplicación directa para momentos de cuidado facial.'],
      ['protectores-solares', 'Protectores solares', 'Protección solar', '04', 'Protectores solares faciales de uso diario con texturas ligeras.']
    ];
    const insertCat = db.prepare(`
      INSERT INTO categories (slug, name, macro_step, step_number, description)
      VALUES (?, ?, ?, ?, ?)
    `);
    for (const c of categories) {
      insertCat.run(...c);
    }
  }

  const prodCount = db.prepare('SELECT COUNT(*) AS count FROM products').get().count;
  if (prodCount === 0) {
    const getCatId = (slug) => db.prepare('SELECT id FROM categories WHERE slug = ?').get(slug).id;

    // Los 20 productos exactos definidos en "Planeación del Negocio" (páginas 4-8)
    const products = [
      {
        name: 'Madagascar Centella Ampoule',
        brand: 'SKIN1004',
        category: 'serums',
        price: 465.00,
        presentation: '55 ml · Gotero',
        key_ingredient: 'Centella asiática',
        target_skin: 'Todo tipo de piel / hidratación ligera',
        description: 'Sérum líquido con centella asiática pensado para quienes buscan cuidar e hidratar su rostro con una textura ligera. Fácil de combinar con cremas hidratantes y protectores solares.',
        container_type: 'dropper',
        accent_color: '#C79B6B',
        stock: 18,
        featured: 1
      },
      {
        name: 'Advanced Snail 96 Mucin Power Essence',
        brand: 'COSRX',
        category: 'esencias',
        price: 430.00,
        presentation: '100 ml · Dispensador',
        key_ingredient: 'Mucina de caracol',
        target_skin: 'Piel que busca hidratación y suavidad',
        description: 'Esencia facial con mucina de caracol que se aplica después de lavar el rostro para ayudar a mantener la piel hidratada y suave antes de la crema hidratante.',
        container_type: 'pump',
        accent_color: '#9E8577',
        stock: 15,
        featured: 1
      },
      {
        name: 'Anthelios UVMune 400 Fluido Invisible',
        brand: 'La Roche-Posay',
        category: 'protectores-solares',
        price: 545.00,
        presentation: '50 ml · Fluido',
        key_ingredient: 'Filtros solares UVMune 400',
        target_skin: 'Uso diario / todo tipo de piel',
        description: 'Protector solar facial en presentación líquida que facilita su aplicación cotidiana y ayuda a proteger la piel del rostro de los rayos del sol.',
        container_type: 'sunscreen',
        accent_color: '#C98A56',
        stock: 22,
        featured: 1
      },
      {
        name: 'Madagascar Centella Toning Toner',
        brand: 'SKIN1004',
        category: 'tonicos',
        price: 420.00,
        presentation: '210 ml · Botella',
        key_ingredient: 'Centella asiática',
        target_skin: 'Preparación posterior a la limpieza',
        description: 'Tónico facial líquido con centella asiática que se utiliza después de la limpieza del rostro para ayudar a mantener la hidratación y preparar la piel para los siguientes productos.',
        container_type: 'toner',
        accent_color: '#C79B6B',
        stock: 14,
        featured: 0
      },
      {
        name: 'Madagascar Centella Watergel Sheet Ampoule Mask',
        brand: 'SKIN1004',
        category: 'mascarillas',
        price: 89.00,
        presentation: '25 ml · 1 mascarilla',
        key_ingredient: 'Centella asiática',
        target_skin: 'Complemento práctico de hidratación',
        description: 'Mascarilla facial de colocación directa durante un tiempo determinado, pensada para complementar la hidratación del rostro de forma práctica y sin preparaciones.',
        container_type: 'mask',
        accent_color: '#B58963',
        stock: 30,
        featured: 0
      },
      {
        name: 'Hydro Boost Water Gel',
        brand: 'Neutrogena',
        category: 'cremas-hidratantes',
        price: 315.00,
        presentation: '50 g · Tarro',
        key_ingredient: 'Ácido hialurónico',
        target_skin: 'Quienes prefieren texturas ligeras tipo gel',
        description: 'Crema hidratante de textura ligera parecida a un gel con ácido hialurónico. Ayuda a mantener el rostro hidratado con sensación fresca dentro de la rutina diaria.',
        container_type: 'jar',
        accent_color: '#7EA5B8',
        stock: 20,
        featured: 0
      },
      {
        name: 'Moisture Surge 100H',
        brand: 'Clinique',
        category: 'cremas-hidratantes',
        price: 790.00,
        presentation: '50 ml · Tarro',
        key_ingredient: 'Fórmula hidratante gel-crema',
        target_skin: 'Hidratación prolongada y fresca',
        description: 'Crema hidratante de textura ligera diseñada para ayudar a mantener la piel hidratada y suave con sensación de frescura después de limpiar el rostro.',
        container_type: 'jar',
        accent_color: '#D49A9A',
        stock: 10,
        featured: 0
      },
      {
        name: 'Niacinamide 10% + Zinc 1%',
        brand: 'The Ordinary',
        category: 'serums',
        price: 255.00,
        presentation: '30 ml · Gotero',
        key_ingredient: 'Niacinamida 10% + Zinc 1%',
        target_skin: 'Apariencia de poros y exceso de grasa',
        description: 'Sérum líquido con niacinamida y zinc dirigido a complementar rutinas enfocadas en cuidar la apariencia de los poros y el exceso de grasa.',
        container_type: 'dropper',
        accent_color: '#8D847E',
        stock: 25,
        featured: 0
      },
      {
        name: 'Anti-Pigment Dual Serum',
        brand: 'Eucerin',
        category: 'serums',
        price: 895.00,
        presentation: '30 ml · Dispensador dual',
        key_ingredient: 'Thiamidol',
        target_skin: 'Piel con manchas y tono desigual',
        description: 'Sérum facial con Thiamidol pensado para complementar el cuidado diario de la piel con manchas y tono desigual mediante una aplicación práctica.',
        container_type: 'pump',
        accent_color: '#9C6857',
        stock: 9,
        featured: 0
      },
      {
        name: 'Relief Sun: Rice + Probiotics',
        brand: 'Beauty of Joseon',
        category: 'protectores-solares',
        price: 399.00,
        presentation: '50 ml · Tubo',
        key_ingredient: 'Extracto de arroz y probióticos',
        target_skin: 'Protección solar diaria de cosmética coreana',
        description: 'Protector solar facial de origen coreano que combina protección frente a los rayos solares con extracto de arroz y probióticos para el cuidado diario del rostro.',
        container_type: 'tube',
        accent_color: '#B8A692',
        stock: 24,
        featured: 1
      },
      {
        name: 'Gel Limpiador Espumoso',
        brand: 'CeraVe',
        category: 'limpiadores',
        price: 325.00,
        presentation: '236 ml · Dispensador',
        key_ingredient: 'Ceramidas',
        target_skin: 'Piel normal a grasa',
        description: 'Gel limpiador con ceramidas que ayuda a limpiar el rostro, retirar suciedad y exceso de grasa acumulados durante el día mientras cuida la barrera natural de la piel.',
        container_type: 'cleanser',
        accent_color: '#6A939E',
        stock: 19,
        featured: 1
      },
      {
        name: 'Sensibio H2O Agua Micelar',
        brand: 'Bioderma',
        category: 'limpiadores',
        price: 349.00,
        presentation: '250 ml · Botella',
        key_ingredient: 'Micelas suaves',
        target_skin: 'Piel sensible',
        description: 'Agua micelar suave para limpiar el rostro y retirar maquillaje e impurezas con ayuda de un algodón, pensada especialmente para piel sensible.',
        container_type: 'micellar',
        accent_color: '#C77A84',
        stock: 16,
        featured: 0
      },
      {
        name: 'Sébium Gel Moussant Actif',
        brand: 'Bioderma',
        category: 'limpiadores',
        price: 385.00,
        presentation: '200 ml · Tubo',
        key_ingredient: 'Complejo limpiador purificante',
        target_skin: 'Piel mixta o grasa con tendencia a imperfecciones',
        description: 'Gel limpiador espumoso de la línea Sébium formulado para apoyar la limpieza diaria de pieles mixtas o grasas retirando suciedad y exceso de grasa.',
        container_type: 'tube',
        accent_color: '#6B998E',
        stock: 12,
        featured: 0
      },
      {
        name: 'Hydrabio Sérum',
        brand: 'Bioderma',
        category: 'serums',
        price: 530.00,
        presentation: '40 ml · Dispensador',
        key_ingredient: 'Complejo hidratante Hydrabio',
        target_skin: 'Piel seca o deshidratada',
        description: 'Sérum de textura ligera de la línea Hydrabio enfocado en aportar hidratación a la piel seca o deshidratada antes de aplicar la crema hidratante.',
        container_type: 'pump',
        accent_color: '#799EB2',
        stock: 11,
        featured: 0
      },
      {
        name: 'Cicabio Crema+',
        brand: 'Bioderma',
        category: 'cremas-hidratantes',
        price: 365.00,
        presentation: '40 ml · Tubo',
        key_ingredient: 'Complejo reparador Cicabio',
        target_skin: 'Piel debilitada o irritada',
        description: 'Crema facial de la línea Cicabio en presentación práctica en tubo, pensada para complementar la rutina de pieles debilitadas o irritadas.',
        container_type: 'tube',
        accent_color: '#9C7C84',
        stock: 15,
        featured: 0
      },
      {
        name: 'Hyaluron Activ B3 Crema de Regeneración Celular',
        brand: 'Avène',
        category: 'cremas-hidratantes',
        price: 760.00,
        presentation: '50 ml · Tarro',
        key_ingredient: 'Ácido hialurónico + Niacinamida',
        target_skin: 'Piel adulta / hidratación y signos de la edad',
        description: 'Crema facial de textura cremosa de fácil aplicación enfocada en la hidratación y el cuidado de la apariencia de los signos de la edad en la piel adulta.',
        container_type: 'jar',
        accent_color: '#B8877A',
        stock: 8,
        featured: 0
      },
      {
        name: 'Acne Control Gel',
        brand: 'CeraVe',
        category: 'serums',
        price: 390.00,
        presentation: '40 ml · Tubo',
        key_ingredient: 'Ácido salicílico + Ceramidas',
        target_skin: 'Piel con tendencia a imperfecciones',
        description: 'Gel facial con ácido salicílico orientado a complementar el cuidado de la piel con tendencia acneica, apoyando el cuidado de la apariencia de poros y textura.',
        container_type: 'tube',
        accent_color: '#6A939E',
        stock: 13,
        featured: 0
      },
      {
        name: 'Skin Renewing Vitamin C Serum',
        brand: 'CeraVe',
        category: 'serums',
        price: 580.00,
        presentation: '30 ml · Tubo',
        key_ingredient: 'Vitamina C + Ceramidas',
        target_skin: 'Luminosidad y apariencia uniforme',
        description: 'Sérum facial que combina vitamina C con ceramidas en una fórmula práctica para complementar la rutina diaria antes de la crema hidratante y el protector solar.',
        container_type: 'tube',
        accent_color: '#9A83B0',
        stock: 10,
        featured: 0
      },
      {
        name: 'Luminous Glow Sérum Facial',
        brand: 'NIVEA',
        category: 'serums',
        price: 345.00,
        presentation: '30 ml · Dispensador',
        key_ingredient: 'Fórmula iluminadora de uso diario',
        target_skin: 'Todo tipo de piel que busca luminosidad',
        description: 'Sérum facial de textura ligera pensado para complementar el cuidado diario del rostro antes de la crema hidratante y ayudar a mejorar su apariencia luminosa.',
        container_type: 'pump',
        accent_color: '#C29B6B',
        stock: 17,
        featured: 0
      },
      {
        name: 'Sensibio Defensive',
        brand: 'Bioderma',
        category: 'cremas-hidratantes',
        price: 445.00,
        presentation: '40 ml · Tubo',
        key_ingredient: 'Tecnología Defensive',
        target_skin: 'Piel sensible',
        description: 'Crema facial de la línea Sensibio enfocada en el cuidado diario de la piel sensible para ayudar a mantener la comodidad del rostro.',
        container_type: 'tube',
        accent_color: '#C77A84',
        stock: 14,
        featured: 0
      }
    ];

    const insertProd = db.prepare(`
      INSERT INTO products (
        name, brand, category_id, price, presentation, key_ingredient,
        target_skin, description, container_type, accent_color, stock, active, featured
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
    `);

    for (const p of products) {
      insertProd.run(
        p.name,
        p.brand,
        getCatId(p.category),
        p.price,
        p.presentation,
        p.key_ingredient,
        p.target_skin,
        p.description,
        p.container_type,
        p.accent_color,
        p.stock,
        p.featured
      );
    }
  }

  const promoCount = db.prepare('SELECT COUNT(*) AS count FROM promotions').get().count;
  if (promoCount === 0) {
    const insertPromo = db.prepare(`
      INSERT INTO promotions (code, description, discount_percent, active)
      VALUES (?, ?, ?, ?)
    `);
    insertPromo.run('YUSKIN10', '10% de descuento de bienvenida en tu rutina facial', 10, 1);
    insertPromo.run('ESENCIA15', '15% de descuento en selección de sérums y esencias', 15, 1);
  }

  const revCount = db.prepare('SELECT COUNT(*) AS count FROM reviews').get().count;
  if (revCount === 0) {
    const insertRev = db.prepare(`
      INSERT INTO reviews (product_id, author_name, rating, comment)
      VALUES (?, ?, ?, ?)
    `);
    insertRev.run(1, 'Mariana R.', 5, 'Textura muy ligera, se absorbe rápido antes del protector solar.');
    insertRev.run(2, 'Sofía M.', 5, 'Deja la piel con sensación suave después de la limpieza.');
    insertRev.run(10, 'Daniela G.', 5, 'No deja sensación pesada ni residuo blanco durante el día.');
    insertRev.run(11, 'Carlos V.', 4, 'Limpia muy bien sin dejar sensación tirante en el rostro.');
  }

  const orderCount = db.prepare('SELECT COUNT(*) AS count FROM orders').get().count;
  if (orderCount === 0) {
    const demoUser = db.prepare('SELECT id, name, email, address FROM users WHERE email = ?').get('andrea.demo@yuskin.mx');
    if (demoUser) {
      const p1 = db.prepare('SELECT id, name, brand, price FROM products WHERE id = 1').get();
      const p10 = db.prepare('SELECT id, name, brand, price FROM products WHERE id = 10').get();
      const subtotal = p1.price + p10.price;
      const shipping = subtotal >= 899 ? 0 : 99;
      const total = subtotal + shipping;
      const orderRes = db.prepare(`
        INSERT INTO orders (
          order_code, user_id, customer_name, customer_email, shipping_address,
          city_state, subtotal, discount, shipping_cost, total, status, payment_status, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?, 'Confirmado', 'Preparado para integración', 'Pedido de demostración inicial')
      `).run(
        'YU-2026-1001',
        demoUser.id,
        demoUser.name,
        demoUser.email,
        demoUser.address,
        'Estado de México',
        subtotal,
        shipping,
        total
      );
      const orderId = Number(orderRes.lastInsertRowid);
      const insertItem = db.prepare(`
        INSERT INTO order_items (order_id, product_id, product_name, brand, unit_price, quantity, line_total)
        VALUES (?, ?, ?, ?, ?, 1, ?)
      `);
      insertItem.run(orderId, p1.id, p1.name, p1.brand, p1.price, p1.price);
      insertItem.run(orderId, p10.id, p10.name, p10.brand, p10.price, p10.price);
    }
  }
}
