ALTER TABLE crm_customer_calls
  ADD COLUMN product_id uuid REFERENCES crm_products(id) ON DELETE SET NULL,
  ADD COLUMN variant_id uuid REFERENCES crm_product_variants(id) ON DELETE SET NULL,
  ADD COLUMN accountant_verified_at timestamptz,
  ADD COLUMN accountant_verified_by uuid REFERENCES users(id) ON DELETE SET NULL;

ALTER TABLE crm_customer_calls
  ADD CONSTRAINT crm_customer_calls_accountant_verification_check
  CHECK (accountant_verified_at IS NULL OR purpose = 'payment');
