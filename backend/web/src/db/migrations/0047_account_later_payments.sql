CREATE TABLE crm_call_account_later_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  call_id uuid NOT NULL REFERENCES crm_customer_calls(id) ON DELETE CASCADE,
  amount numeric(18, 2) NOT NULL CHECK (amount > 0),
  paid_on date NOT NULL,
  reference varchar(120),
  note varchar(500),
  created_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX crm_account_later_payments_call_idx ON crm_call_account_later_payments(call_id, created_at, id);
