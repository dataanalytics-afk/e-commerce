ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_method varchar(16) NOT NULL DEFAULT 'manual';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_status varchar(16) NOT NULL DEFAULT 'pending';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS razorpay_order_id varchar(100);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS razorpay_payment_id varchar(100);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS paid_at timestamptz;
CREATE UNIQUE INDEX IF NOT EXISTS orders_razorpay_order_unique ON orders (razorpay_order_id) WHERE razorpay_order_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS orders_razorpay_payment_unique ON orders (razorpay_payment_id) WHERE razorpay_payment_id IS NOT NULL;
CREATE TABLE IF NOT EXISTS razorpay_webhook_events (
  event_id varchar(100) PRIMARY KEY,
  received_at timestamptz NOT NULL DEFAULT now()
);
