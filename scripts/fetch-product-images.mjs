import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.join(process.cwd(), 'public', 'images', 'products');
fs.mkdirSync(OUT_DIR, { recursive: true });

const PRODUCTS = [
  { id: 1, queries: ['SKIN1004 Madagascar Centella Ampoule', 'Madagascar Centella Ampoule'] },
  { id: 2, queries: ['COSRX Advanced Snail 96 Mucin Power Essence', 'Snail 96 Mucin'] },
  { id: 3, queries: ['La Roche Posay Anthelios UVMune 400 Fluido', 'Anthelios UVMune 400'] },
  { id: 4, queries: ['SKIN1004 Madagascar Centella Toning Toner', 'Centella Toning Toner'] },
  { id: 5, queries: ['SKIN1004 Madagascar Centella Watergel Sheet Ampoule Mask', 'SKIN1004 mask'] },
  { id: 6, queries: ['Neutrogena Hydro Boost Water Gel'] },
  { id: 7, queries: ['Clinique Moisture Surge 100H', 'Clinique Moisture Surge'] },
  { id: 8, queries: ['The Ordinary Niacinamide 10 Zinc 1'] },
  { id: 9, queries: ['Eucerin Anti-Pigment Dual Serum', 'Eucerin Anti Pigment'] },
  { id: 10, queries: ['Beauty of Joseon Relief Sun Rice Probiotics', 'Beauty of Joseon Relief Sun'] },
  { id: 11, queries: ['CeraVe Foaming Cleanser', 'CeraVe Gel Limpiador Espumoso'] },
  { id: 12, queries: ['Bioderma Sensibio H2O'] },
  { id: 13, queries: ['Bioderma Sebium Gel Moussant Actif', 'Bioderma Sebium Gel Moussant'] },
  { id: 14, queries: ['Bioderma Hydrabio Serum'] },
  { id: 15, queries: ['Bioderma Cicabio Creme', 'Bioderma Cicabio'] },
  { id: 16, queries: ['Avene Hyaluron Activ B3', 'Avène Hyaluron Activ'] },
  { id: 17, queries: ['CeraVe Blemish Control Gel', 'CeraVe Acne Control Gel'] },
  { id: 18, queries: ['CeraVe Skin Renewing Vitamin C Serum', 'CeraVe Vitamin C'] },
  { id: 19, queries: ['NIVEA Luminous630', 'Nivea Luminous'] },
  { id: 20, queries: ['Bioderma Sensibio Defensive'] }
];

async function searchOBF(query) {
  const url = `https://world.openbeautyfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(query)}&search_simple=1&action=process&json=1&page_size=5`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'YUSkin-AcademicProject/1.0' }
  });
  if (!res.ok) return null;
  const data = await res.json();
  for (const p of data.products || []) {
    const imgUrl = p.image_front_url || p.image_url;
    if (imgUrl && imgUrl.startsWith('http')) {
      return { imgUrl, matchedName: p.product_name || query };
    }
  }
  return null;
}

async function downloadFile(url, dest) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'YUSkin-AcademicProject/1.0' }
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 2000) throw new Error('Image too small');
  fs.writeFileSync(dest, buf);
}

const results = [];
for (const item of PRODUCTS) {
  let found = null;
  for (const q of item.queries) {
    try {
      found = await searchOBF(q);
      if (found) break;
    } catch {
      // try next query
    }
  }
  if (found) {
    const ext = found.imgUrl.toLowerCase().includes('.png') ? '.png' : '.jpg';
    const fileName = `product-${item.id}${ext}`;
    const dest = path.join(OUT_DIR, fileName);
    try {
      await downloadFile(found.imgUrl, dest);
      results.push({ id: item.id, status: 'ok', file: `/images/products/${fileName}`, matched: found.matchedName });
      console.log(`✔ #${item.id}: ${fileName} (${found.matchedName})`);
    } catch (e) {
      results.push({ id: item.id, status: 'download_failed', error: e.message });
      console.log(`✖ #${item.id}: download failed (${e.message})`);
    }
  } else {
    results.push({ id: item.id, status: 'not_found' });
    console.log(`✖ #${item.id}: not found on OBF`);
  }
}

fs.writeFileSync(path.join(OUT_DIR, 'manifest.json'), JSON.stringify(results, null, 2));
