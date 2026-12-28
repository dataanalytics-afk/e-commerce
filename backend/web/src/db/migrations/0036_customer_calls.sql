CREATE TABLE crm_customer_calls (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES crm_customers(id),
  outcome varchar(32) NOT NULL CHECK (outcome IN ('connected', 'no_answer', 'busy', 'switched_off', 'wrong_number', 'callback_requested')),
  response text,
  interest varchar(32) CHECK (interest IN ('needs_quote', 'has_stock', 'order_expected', 'not_interested')),
  next_action varchar(32) NOT NULL CHECK (next_action IN ('call', 'visit', 'send_quote', 'send_sample', 'none')),
  follow_up_at timestamptz,
  assigned_to uuid REFERENCES employees(user_id),
  created_by uuid NOT NULL REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  completed_by uuid REFERENCES users(id),
  CONSTRAINT crm_customer_calls_follow_up_check CHECK (
    (next_action = 'none' AND follow_up_at IS NULL)
    OR (next_action <> 'none' AND follow_up_at IS NOT NULL AND assigned_to IS NOT NULL)
  ),
  CONSTRAINT crm_customer_calls_completion_check CHECK ((completed_at IS NULL) = (completed_by IS NULL))
);
CREATE INDEX crm_customer_calls_customer_created_idx ON crm_customer_calls (customer_id, created_at DESC, id DESC);
CREATE INDEX crm_customer_calls_open_follow_up_idx ON crm_customer_calls (follow_up_at, id) WHERE follow_up_at IS NOT NULL AND completed_at IS NULL;
