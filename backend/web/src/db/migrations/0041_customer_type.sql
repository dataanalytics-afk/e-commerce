ALTER TABLE crm_customers
  ADD COLUMN customer_type varchar(16),
  ALTER COLUMN company_name DROP NOT NULL;

ALTER TABLE crm_customers
  ADD CONSTRAINT crm_customers_customer_type_check
    CHECK (customer_type IN ('normal', 'industry')),
  ADD CONSTRAINT crm_customers_industry_company_check
    CHECK (customer_type IS DISTINCT FROM 'industry' OR
      (company_name IS NOT NULL AND length(btrim(company_name)) > 0));
