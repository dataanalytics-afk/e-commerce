ALTER TABLE crm_customer_calls
  ADD COLUMN purpose varchar(32) CHECK (purpose IN ('payment', 'product_requirement'));
