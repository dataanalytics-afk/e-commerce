/** Reviewable WooCommerce import. Prepare and inspect before any database write. */
import { readFile, writeFile, mkdir, access } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { eq } from "drizzle-orm";
import { z } from "zod";

type SourceProduct = {
  id: number; name: string; slug: string; permalink: string; sku: string;
  short_description: string; description: string;
  prices?: { price: string; currency_code: string; currency_minor_unit: number };
  categories?: { name: string; slug: string }[];
  images?: { src: string; alt: string }[];
  attributes?: { name: string; terms?: string[] }[];
};
type ReviewedProduct = {
  sourceId: number; sourceUrl: string; name: string; slug: string; category: "lubricants";
  brand: string; grade: string | null; capacity: string | null; size: string | null;
  description: string; summary: string; specs: Record<string, string>; sku: string | null;
  hsnCode: string | null; gstRate: number | null;
  pricePaise: number | null; stock: number | null; imageSource: string | null; imageLocal: string | null;
};
const reviewedSchema = z.array(z.object({
  sourceId: z.number().int().positive(), sourceUrl: z.url(), name: z.string().min(2),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/), category: z.literal("lubricants"),
  brand: z.string().min(1), grade: z.string().nullable(), capacity: z.string().nullable(), size: z.string().nullable(),
  summary: z.string(), description: z.string().min(10), specs: z.record(z.string(), z.string()),
  sku: z.string().min(1).nullable(), pricePaise: z.number().int().positive().nullable(),
  hsnCode: z.string().regex(/^\d{4,12}$/).nullable().default(null),
  gstRate: z.number().int().min(0).max(100).nullable().default(null),
  stock: z.number().int().min(0).nullable(), imageSource: z.url().nullable(),
  imageLocal: z.string().startsWith("/products/").nullable(),
}));

const root = process.cwd();
const sourceFile = path.join(root, "data/old-site/woocommerce-products.json");
const reviewFile = path.join(root, "data/old-site/products.review.json");
const reportFile = path.join(root, "data/old-site/missing-fields.md");
const csvFile = path.join(root, "data/old-site/products.csv");
const imageDir = path.resolve(root, "../../frontend/public/products");
const frontendFile = path.resolve(root, "../../frontend/data/old-site-products.json");

function plain(html: string | undefined): string {
  return (html ?? "")
    .replace(/<\/?(?:p|li|br|h[1-6])[^>]*>/gi, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"').replace(/&#39;|&apos;/gi, "'")
    .replace(/\s+/g, " ").trim();
}
function slugify(value: string): string {
  return value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 190);
}
function extractSpecs(html: string): Record<string, string> {
  const section = html.match(/<h2[^>]*>\s*Product Specifications\s*<\/h2>([\s\S]*?)(?=<h2|$)/i)?.[1] ?? "";
  const entries = [...section.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)]
    .map(match => plain(match[1]).match(/^([^:]{2,45}):\s*(.+)$/))
    .filter((match): match is RegExpMatchArray => Boolean(match));
  return Object.fromEntries(entries.map(match => [match[1].trim(), match[2].trim()]));
}
function csv(value: unknown): string {
  const text = value == null ? "" : typeof value === "object" ? JSON.stringify(value) : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}
function issues(product: ReviewedProduct): string[] {
  const missing: string[] = [];
  if (!product.name) missing.push("name");
  if (!product.description) missing.push("description");
  if (!product.sku) missing.push("SKU");
  if (!product.hsnCode) missing.push("HSN code");
  if (product.gstRate === null || product.gstRate === undefined) missing.push("GST rate");
  if (!product.pricePaise || product.pricePaise <= 0) missing.push("INR price");
  if (product.stock === null || product.stock < 0) missing.push("stock");
  if (!product.imageSource) missing.push("image");
  if (!product.imageLocal) missing.push("optimized image");
  return missing;
}
async function save(products: ReviewedProduct[]) {
  await mkdir(path.dirname(reviewFile), { recursive: true });
  await mkdir(path.dirname(frontendFile), { recursive: true });
  await writeFile(reviewFile, JSON.stringify(products, null, 2) + "\n");
  await writeFile(frontendFile, JSON.stringify(products, null, 2) + "\n");
  const fields: (keyof ReviewedProduct)[] = ["sourceId", "sourceUrl", "name", "slug", "category", "brand", "grade", "capacity", "size", "summary", "description", "specs", "sku", "hsnCode", "gstRate", "pricePaise", "stock", "imageSource", "imageLocal"];
  await writeFile(csvFile, [fields.join(","), ...products.map(p => fields.map(f => csv(p[f])).join(","))].join("\n") + "\n");
  await writeReport(products);
}
async function writeReport(products: ReviewedProduct[]) {
  const missing = products.map(p => ({ p, fields: issues(p) }));
  const lines = ["# Old-site product import review", "", "Source: `backend/data/old-site/woocommerce-products.json`", `Products: ${products.length}`, `Ready to import: ${missing.filter(x => !x.fields.length).length}`, "", "The public feed contains 24 records; one repeated HydroZYP-68 name was deduplicated. The old feed uses USD and zero prices. Zero is treated as **missing**, never as a selling price. No stock, SKU, HSN code or GST rate is published.", "", "| Product | Missing required fields | Other details to verify |", "| --- | --- | --- |"];
  for (const { p, fields } of missing) {
    const optional = [!p.grade && "grade", !p.capacity && "capacity", !p.size && "size"].filter(Boolean).join(", ");
    lines.push(`| ${p.name.replace(/\|/g, "\\|")} | ${fields.join(", ") || "â€”"} | ${optional || "â€”"} |`);
  }
  lines.push("", "Fill `products.review.json` with approved SKU, HSN code, GST rate, INR price in paise, and stock before `catalog:apply`. The import refuses to write while any required field is missing. Use `catalog:report` to refresh this report without overwriting manual review edits.");
  await writeFile(reportFile, lines.join("\n") + "\n");
}

async function prepare() {
  const source = JSON.parse(await readFile(sourceFile, "utf8")) as SourceProduct[];
  const seen = new Set<string>();
  const products: ReviewedProduct[] = [];
  for (const item of source) {
    const slug = slugify(item.name);
    if (!slug || seen.has(slug)) continue;
    seen.add(slug);
    const description = plain(item.description) || plain(item.short_description);
    const capacity = item.name.match(/\b\d+(?:\.\d+)?\s*(?:litres?|ltr|l|kg|ml)\b/i)?.[0] ?? null;
    const grade = item.name.match(/\b(?:\d{1,2}W[- ]?\d{2}|ISO\s*VG\s*\d+|\bAW[- ]?\d+)\b/i)?.[0] ?? null;
    const specs = { ...extractSpecs(item.description), ...Object.fromEntries((item.attributes ?? []).map(a => [a.name, (a.terms ?? []).join(", ")]).filter(([, v]) => v)) };
    // The old feed reports $0. Do not convert its value to INR or invent a price.
    const pricePaise = item.prices?.currency_code === "INR" && Number(item.prices.price) > 0
      ? Number(item.prices.price) * 10 ** (2 - item.prices.currency_minor_unit) : null;
    products.push({ sourceId: item.id, sourceUrl: item.permalink, name: item.name, slug,
      category: "lubricants", brand: "Oltimo", grade, capacity, size: null, summary: plain(item.short_description), description, specs,
      sku: item.sku || null, hsnCode: null, gstRate: null, pricePaise, stock: null, imageSource: item.images?.[0]?.src ?? null, imageLocal: null });
  }
  await save(products);
  console.log(`Prepared ${products.length} unique products. Review ${reportFile}`);
}

async function images() {
  const products = reviewedSchema.parse(JSON.parse(await readFile(reviewFile, "utf8")));
  await mkdir(imageDir, { recursive: true });
  for (const product of products) {
    if (!product.imageSource) continue;
    const url = new URL(product.imageSource);
    if (url.protocol !== "https:" || url.hostname !== "oltimo.co.in") throw new Error(`Unexpected image host: ${url.href}`);
    const target = path.join(imageDir, `${product.slug}.webp`);
    try {
      await access(target);
    } catch {
      const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
      if (!response.ok) throw new Error(`Image ${url.href}: HTTP ${response.status}`);
      const bytes = Buffer.from(await response.arrayBuffer());
      if (bytes.length > 8_000_000) throw new Error(`Image too large: ${url.href}`);
      await sharp(bytes).rotate().resize({ width: 1200, withoutEnlargement: true }).webp({ quality: 76, effort: 4 }).toFile(target);
    }
    product.imageLocal = `/products/${product.slug}.webp`;
  }
  await save(products);
  console.log(`Optimized ${products.filter(p => p.imageLocal).length} product images.`);
}

async function apply() {
  const productsToImport = reviewedSchema.parse(JSON.parse(await readFile(reviewFile, "utf8")));
  await writeReport(productsToImport);
  const incomplete = productsToImport.filter(p => issues(p).length);
  if (incomplete.length) throw new Error(`${incomplete.length} products have missing required fields. Review ${reportFile}; no database changes made.`);
  if (new Set(productsToImport.map(p => p.slug)).size !== productsToImport.length || new Set(productsToImport.map(p => p.sku)).size !== productsToImport.length) {
    throw new Error("Duplicate slugs or SKUs in reviewed products; no database changes made.");
  }
  const { db, pool } = await import("../config/database.js");
  const { categories } = await import("../modules/website/categories/categories.schema.js");
  const { products } = await import("../modules/website/products/products.schema.js");
  const { productVariants } = await import("../modules/website/products/product-variants.schema.js");
  const { productMedia } = await import("../modules/website/products/product-media.schema.js");
  try {
    await db.transaction(async tx => {
      let [category] = await tx.select().from(categories).where(eq(categories.slug, "lubricants")).limit(1);
      if (!category) [category] = await tx.insert(categories).values({ name: "Lubricants", slug: "lubricants" }).returning();
      for (const item of productsToImport) {
        const [existing] = await tx.select({ id: products.id }).from(products).where(eq(products.slug, item.slug)).limit(1);
        if (existing) continue; // Never overwrite an admin-edited product.
        const [product] = await tx.insert(products).values({ name: item.name, slug: item.slug, categoryId: category.id,
          description: item.description, sku: item.sku, brand: item.brand, grade: item.grade, capacity: item.capacity,
          size: item.size, specs: item.specs, sourceUrl: item.sourceUrl, hsnCode: item.hsnCode, gstRate: item.gstRate, isActive: true }).returning();
        await tx.insert(productVariants).values({ productId: product.id, name: item.capacity || "Standard", price: item.pricePaise!, stock: item.stock! });
        if (item.imageLocal) await tx.insert(productMedia).values({ productId: product.id, url: item.imageLocal, publicId: `old-site-${item.sourceId}`, resourceType: "image" });
      }
    });
  } finally { await pool.end(); }
  console.log("Import complete. Existing products were left untouched.");
}

const mode = process.argv[2];
if (mode === "--prepare") await prepare();
else if (mode === "--images") await images();
else if (mode === "--report") await writeReport(reviewedSchema.parse(JSON.parse(await readFile(reviewFile, "utf8"))));
else if (mode === "--apply") await apply();
else throw new Error("Use --prepare, --images, --report, or --apply");

