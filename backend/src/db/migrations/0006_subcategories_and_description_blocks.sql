-- Subcategories: belong to a category, products may optionally point at one.
CREATE TABLE IF NOT EXISTS "subcategories" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "category_id" uuid NOT NULL REFERENCES "categories"("id") ON DELETE CASCADE,
  "name" varchar(255) NOT NULL,
  "slug" varchar(255) NOT NULL UNIQUE,
  "created_at" timestamptz DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "subcategories_category_id_idx" ON "subcategories" ("category_id");

ALTER TABLE "products"
  ADD COLUMN IF NOT EXISTS "subcategory_id" uuid REFERENCES "subcategories"("id") ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS "products_subcategory_id_idx" ON "products" ("subcategory_id");

-- Structured product description: ordered blocks (headings, paragraphs, lists...)
DO $$ BEGIN
  CREATE TYPE "public"."description_block_type" AS ENUM (
    'heading', 'paragraph', 'bullet_list', 'numbered_list', 'note', 'divider'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "product_description_blocks" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "product_id" uuid NOT NULL REFERENCES "products"("id") ON DELETE CASCADE,
  "type" "description_block_type" NOT NULL,
  "level" integer,
  "content" text,
  "items" jsonb,
  "sort_order" integer DEFAULT 0 NOT NULL,
  "created_at" timestamptz DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "product_description_blocks_product_id_idx"
  ON "product_description_blocks" ("product_id");
