// Draft catalog from the user-provided photos and publicly listed Oltimo products.
// Preview by default; --apply adds missing CRM products and variants without modifying existing rows.
const fs = require('node:fs');
const path = require('node:path');
const { parse } = require('dotenv');
const { Client } = require('pg');

const catalog = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../data/crm-catalog-photo-draft.json'), 'utf8'));
const key = (name) => name.trim().replace(/\s+/g, ' ').toLocaleLowerCase('en-US');
const file = path.resolve(__dirname, '../.env');
const url = process.env.DATABASE_URL || (fs.existsSync(file) ? parse(fs.readFileSync(file)).DATABASE_URL : undefined);
if (!url) throw new Error('DATABASE_URL is missing');
const apply = process.argv.includes('--apply');

async function main() {
  const db = new Client({ connectionString: url, connectionTimeoutMillis: 8000 });
  await db.connect();
  try {
    await db.query('BEGIN');
    await db.query('SELECT pg_advisory_xact_lock(825310, 20261230)');
    const existingProducts = await db.query('SELECT id, name FROM crm_products');
    const existingVariants = await db.query('SELECT product_id, name FROM crm_product_variants');
    const products = new Map(existingProducts.rows.map((p) => [key(p.name), p.id]));
    const variants = new Set(existingVariants.rows.map((v) => `${v.product_id}:${key(v.name)}`));
    let addedProducts = 0;
    let addedVariants = 0;
    const seen = new Set();
    const seenProducts = new Set();
    const missing = []; 
    for (const [name, variantNames] of catalog) {
      if (!name?.trim() || name.length > 160 || !Array.isArray(variantNames)) throw new Error(`Invalid product: ${name}`);
      const productKey = key(name);
      let id = products.get(productKey);
      if (!id && !seenProducts.has(productKey)) {
        addedProducts++;
        if (apply) {
          const result = await db.query('INSERT INTO crm_products (name) VALUES ($1) RETURNING id', [name]);
          id = result.rows[0].id;
          products.set(productKey, id);
        }
      }
      seenProducts.add(productKey);
      for (const variant of variantNames) {
        if (!variant?.trim() || variant.length > 160) throw new Error(`Invalid variant: ${name} / ${variant}`);
        const variantKey = `${productKey}:${key(variant)}`;
        if (seen.has(variantKey)) continue;
        seen.add(variantKey);
        if (id && variants.has(`${id}:${key(variant)}`)) continue;
        addedVariants++;
        missing.push(`${name} / ${variant}`);
        if (apply) {
          await db.query('INSERT INTO crm_product_variants (product_id, name) VALUES ($1, $2)', [id, variant]);
          variants.add(`${id}:${key(variant)}`);
        }
      }
    }
    if (apply) await db.query('COMMIT');
    else await db.query('ROLLBACK');
    console.log(JSON.stringify({ mode: apply ? 'applied' : 'preview', catalogProducts: new Set(catalog.map(([name]) => key(name))).size, catalogVariants: seen.size, existingProducts: existingProducts.rowCount, newProducts: addedProducts, newVariants: addedVariants, missing: apply ? undefined : missing }, null, 2));
  } catch (error) {
    await db.query('ROLLBACK').catch(() => {});
    throw error;
  } finally { await db.end(); }
}
main().catch((error) => { console.error('Catalog import failed:', error.code || error.message); process.exitCode = 1; });
