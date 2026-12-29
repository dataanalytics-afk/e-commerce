ALTER TABLE crm_customers
  ALTER COLUMN customer_name DROP NOT NULL,
  ALTER COLUMN address DROP NOT NULL,
  ALTER COLUMN contact_number DROP NOT NULL;

ALTER TABLE crm_customers
  ADD CONSTRAINT crm_customers_normal_company_required_check
    CHECK (customer_type IS DISTINCT FROM 'normal' OR
      (company_name IS NOT NULL AND length(btrim(company_name)) > 0)),
  ADD CONSTRAINT crm_customers_industry_fields_required_check
    CHECK (customer_type IS DISTINCT FROM 'industry' OR
      (customer_name IS NOT NULL AND length(btrim(customer_name)) > 0 AND
       company_name IS NOT NULL AND length(btrim(company_name)) > 0 AND
       address IS NOT NULL AND length(btrim(address)) > 0 AND
       contact_number IS NOT NULL AND length(btrim(contact_number)) > 0));
