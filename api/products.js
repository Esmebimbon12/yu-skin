// Datos de productos para Vercel (sin dependencia de BD local)
const products = [
  {
    id: 1,
    name: "Cleanser Premium",
    brand: "YU Skin",
    category_id: 1,
    price: 299,
    presentation: "120ml",
    key_ingredient: "Ácido Hialurónico",
    target_skin: "Piel Sensible",
    description: "Limpiador suave que elimina impurezas sin dañar la barrera natural de la piel",
    container_type: "cleanser",
    accent_color: "#C97B5F",
    stock: 50,
    active: 1,
    featured: 1,
    category_name: "Limpieza",
    category_slug: "limpieza",
    macro_step: "Paso 1: Limpieza"
  },
  {
    id: 2,
    name: "Essence Hydrating",
    brand: "YU Skin",
    category_id: 2,
    price: 349,
    presentation: "150ml",
    key_ingredient: "Glicerina Vegetal",
    target_skin: "Todos los tipos",
    description: "Esencia hidratante que prepara la piel para los tratamientos posteriores",
    container_type: "essence",
    accent_color: "#D4A574",
    stock: 45,
    active: 1,
    featured: 1,
    category_name: "Hidratación",
    category_slug: "hidratacion",
    macro_step: "Paso 2: Hidratación"
  },
  {
    id: 3,
    name: "Serum Brightening",
    brand: "YU Skin",
    category_id: 3,
    price: 449,
    presentation: "30ml",
    key_ingredient: "Vitamina C",
    target_skin: "Piel Opaca",
    description: "Suero luminoso que ilumina y unifica el tono de la piel",
    container_type: "serum",
    accent_color: "#E6A99C",
    stock: 60,
    active: 1,
    featured: 1,
    category_name: "Tratamiento",
    category_slug: "tratamiento",
    macro_step: "Paso 3: Tratamiento"
  },
  {
    id: 4,
    name: "Moisturizer Luxe",
    brand: "YU Skin",
    category_id: 4,
    price: 379,
    presentation: "50ml",
    key_ingredient: "Manteca de Karité",
    target_skin: "Piel Seca",
    description: "Crema nutritiva de lujo que restaura la hidratación profunda",
    container_type: "jar",
    accent_color: "#C97B5F",
    stock: 55,
    active: 1,
    featured: 1,
    category_name: "Nutrición",
    category_slug: "nutricion",
    macro_step: "Paso 4: Nutrición"
  },
  {
    id: 5,
    name: "Sunscreen SPF50",
    brand: "YU Skin",
    category_id: 5,
    price: 329,
    presentation: "75ml",
    key_ingredient: "Óxido de Zinc",
    target_skin: "Protección Diaria",
    description: "Protector solar de amplio espectro con acabado mate elegante",
    container_type: "sunscreen",
    accent_color: "#D4A574",
    stock: 70,
    active: 1,
    featured: 1,
    category_name: "Protección",
    category_slug: "proteccion",
    macro_step: "Paso 5: Protección"
  }
];

const categories = [
  {
    id: 1,
    name: "Limpieza",
    slug: "limpieza",
    macro_step: "Paso 1: Limpieza",
    step_number: 1,
    product_count: 1
  },
  {
    id: 2,
    name: "Hidratación",
    slug: "hidratacion",
    macro_step: "Paso 2: Hidratación",
    step_number: 2,
    product_count: 1
  },
  {
    id: 3,
    name: "Tratamiento",
    slug: "tratamiento",
    macro_step: "Paso 3: Tratamiento",
    step_number: 3,
    product_count: 1
  },
  {
    id: 4,
    name: "Nutrición",
    slug: "nutricion",
    macro_step: "Paso 4: Nutrición",
    step_number: 4,
    product_count: 1
  },
  {
    id: 5,
    name: "Protección",
    slug: "proteccion",
    macro_step: "Paso 5: Protección",
    step_number: 5,
    product_count: 1
  }
];

export default function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Content-Type', 'application/json');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  // GET /api/products
  if (req.method === 'GET' && req.url === '/api/products') {
    return res.status(200).json({ products, brands: ['YU Skin'] });
  }

  // GET /api/categories
  if (req.method === 'GET' && req.url === '/api/categories') {
    return res.status(200).json({ categories });
  }

  // GET /api/products/:id
  const productMatch = req.url.match(/^\/api\/products\/(\d+)$/);
  if (req.method === 'GET' && productMatch) {
    const id = Number(productMatch[1]);
    const product = products.find(p => p.id === id);
    if (!product) return res.status(404).json({ error: 'Producto no encontrado' });
    return res.status(200).json({ product, reviews: [] });
  }

  // Health check
  if (req.url === '/api/health') {
    return res.status(200).json({
      status: 'ok',
      brand: 'YU Skin',
      message: 'API running on Vercel'
    });
  }

  res.status(404).json({ error: 'Not found' });
}
