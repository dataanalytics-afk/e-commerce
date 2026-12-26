ALTER TABLE crm_customers ADD COLUMN source_spreadsheet text;
ALTER TABLE crm_customers ADD COLUMN source_tab text;
ALTER TABLE crm_customers ADD COLUMN source_row integer;
CREATE UNIQUE INDEX crm_customers_source_idx ON crm_customers (source_spreadsheet, source_tab, source_row) WHERE source_spreadsheet IS NOT NULL;
