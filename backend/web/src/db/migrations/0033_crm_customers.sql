CREATE TABLE crm_customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_name varchar(120) NOT NULL CHECK (length(btrim(customer_name)) > 0),
  company_name varchar(160) NOT NULL CHECK (length(btrim(company_name)) > 0),
  address text NOT NULL CHECK (length(btrim(address)) > 0),
  contact_number varchar(20) NOT NULL CHECK (length(btrim(contact_number)) > 0),
  another_number varchar(20),
  email varchar(255),
  converted_by uuid REFERENCES employees(user_id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX crm_customers_created_at_idx ON crm_customers (created_at DESC);
CREATE INDEX crm_customers_converted_by_idx ON crm_customers (converted_by);
