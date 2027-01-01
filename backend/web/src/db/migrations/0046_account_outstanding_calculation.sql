UPDATE crm_call_account_order_details
SET new_outstanding = CASE WHEN order_value IS NULL THEN NULL ELSE
  order_value + COALESCE(previous_pending_payment, 0)
  - COALESCE(payment_received_at_delivery, 0) - COALESCE(payment_received, 0)
END;

-- Reject stale balances from any writer, including clients bypassing the CRM API.
ALTER TABLE crm_call_account_order_details
  ADD CONSTRAINT crm_account_outstanding_matches_amounts CHECK (
    new_outstanding IS NOT DISTINCT FROM (
      CASE WHEN order_value IS NULL THEN NULL ELSE
        order_value + COALESCE(previous_pending_payment, 0)
        - COALESCE(payment_received_at_delivery, 0) - COALESCE(payment_received, 0)
      END
    )
  );
