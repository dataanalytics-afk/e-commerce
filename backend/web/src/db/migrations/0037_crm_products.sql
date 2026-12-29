-- CRM-only catalog; no relationship to storefront products or variants.
CREATE TABLE crm_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name varchar(160) NOT NULL CHECK (length(btrim(name)) > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX crm_products_created_idx ON crm_products (created_at DESC, id DESC);

CREATE TABLE crm_product_variants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES crm_products(id) ON DELETE CASCADE,
  name varchar(160) NOT NULL CHECK (length(btrim(name)) > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT crm_product_variants_name_unique UNIQUE (product_id, name)
);
CREATE INDEX crm_product_variants_product_idx ON crm_product_variants (product_id, created_at, id);

INSERT INTO permissions (name)
SELECT requested.name FROM (VALUES ('crm_product:read'), ('crm_product:create'), ('crm_product:update'), ('crm_product:delete')) AS requested(name)
WHERE NOT EXISTS (SELECT 1 FROM permissions p WHERE p.name = requested.name);

INSERT INTO roles_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r CROSS JOIN permissions p
WHERE (r.name = 'admin' AND p.name IN ('crm_product:read', 'crm_product:create', 'crm_product:update', 'crm_product:delete'))
   OR (r.name IN ('telecaller', 'salesperson') AND p.name = 'crm_product:read')
ON CONFLICT (role_id, permission_id) DO NOTHING;
