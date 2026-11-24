# Phase 3 — catalogue import and review

## Source and result

The public WooCommerce Store API at `https://oltimo.co.in/wp-json/wc/store/v1/products?per_page=100&page=1` returned 24 product records on 24 November 2026. The normalizer deduplicated one repeated HydroZYP-68 name, leaving 23 products. All 23 have source images, which were downloaded and optimized as local WebP files under `frontend/public/products/` (about 0.99 MB total). The data is in:

- `backend/data/old-site/woocommerce-products.json` — original source snapshot
- `backend/data/old-site/products.review.json` — normalized review copy
- `backend/data/old-site/products.csv` — spreadsheet-friendly copy
- `backend/data/old-site/missing-fields.md` — row-by-row missing-field report
- `frontend/data/old-site-products.json` — source for server-rendered category/product pages

The old feed reports every price as **0 USD**, has no SKUs, and provides no stock quantities. These values are missing, not valid sellable prices. **Zero products are ready for import.** The importer refuses all database changes until all records have a reviewed SKU, INR price in paise, and stock quantity. Grades, capacities and specifications were extracted where available and flagged where missing.

## Review and import workflow

1. Review `backend/data/old-site/missing-fields.md` and fill `products.review.json` with approved SKU, `pricePaise`, and `stock` values. Confirm categories, grades, capacities, descriptions and images too.
2. Before deploying a backend version that uses the new fields, run `npm run db:apply -- src/db/migrations/0013_product_catalogue_fields.sql` from `backend/` against the intended database. Do this before restarting the updated API; the migration adds nullable product metadata columns and a unique SKU index.
3. Run `npm run catalog:apply` from `backend/`. This command rechecks every row, inserts only new slugs in one transaction, and never overwrites an existing product.
4. `npm run catalog:prepare` rebuilds the review file and report from the source snapshot. It overwrites manual review edits; keep a copy before rerunning. `npm run catalog:images` verifies/downloads images and updates local URLs.

The admin Products screen also accepts a CSV with `name,slug,category,description,sku,brand,grade,capacity,size,price_inr,stock,variant_name,specs_json`. It previews and validates rows, refuses duplicate slugs/SKUs already in the store, and reports per-row import failures. An admin can download the template on that screen. Existing products remain untouched.

## Pages

- `/lubricants` shows 23 sourced products. `/lubricants/[slug]` shows summary, available specifications, a source link and an enquiry path. Missing price/stock are shown as “Price on request”; no Add to cart is shown for these unpriced source records.
- `/batteries` and `/tyres` have separate category pages and enquiry paths. Their images are illustrative. Approved product lists for these categories are still needed.
- The existing live `/shop` and `/products/[slug]` flows remain available for database products. Once the reviewed products are imported, their live price and stock can be managed there.
