ALTER TABLE crm_customers
  ADD COLUMN assigned_to uuid REFERENCES employees(user_id) ON DELETE SET NULL;
CREATE INDEX crm_customers_assigned_to_idx ON crm_customers (assigned_to);
