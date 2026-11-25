CREATE TABLE IF NOT EXISTS shipments (
  order_id uuid PRIMARY KEY REFERENCES orders(id) ON DELETE RESTRICT,
  status varchar(20) NOT NULL DEFAULT 'creating',
  shiprocket_order_id integer,
  shiprocket_shipment_id integer,
  awb_code varchar(60),
  provider_message text,
  created_at timestamptz NOT NULL DEFAULT now()
);
