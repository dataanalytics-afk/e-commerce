ALTER TABLE products ADD COLUMN IF NOT EXISTS sku varchar(100);
ALTER TABLE products ADD COLUMN IF NOT EXISTS brand varchar(100);
ALTER TABLE products ADD COLUMN IF NOT EXISTS grade varchar(100);
ALTER TABLE products ADD COLUMN IF NOT EXISTS capacity varchar(100);
ALTER TABLE products ADD COLUMN IF NOT EXISTS size varchar(100);
ALTER TABLE products ADD COLUMN IF NOT EXISTS specs jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE products ADD COLUMN IF NOT EXISTS source_url text;
CREATE UNIQUE INDEX IF NOT EXISTS products_sku_unique ON products (sku) WHERE sku IS NOT NULL;
