-- Migration: Add Secure Order Status Update Function
-- Run this migration in Supabase SQL Editor to enable robust, secure status updates by sellers.

CREATE OR REPLACE FUNCTION update_order_status_by_seller(
  p_order_id UUID,
  p_status VARCHAR,
  p_seller_id UUID
)
RETURNS JSON
SECURITY DEFINER
AS $$
DECLARE
  v_is_seller BOOLEAN;
  v_updated_order RECORD;
BEGIN
  -- Verify the seller actually owns at least one product in this order
  SELECT EXISTS (
    SELECT 1 FROM order_items
    JOIN products ON order_items.product_id = products.id
    WHERE order_items.order_id = p_order_id
    AND products.seller_id = p_seller_id
  ) INTO v_is_seller;

  IF NOT v_is_seller THEN
    RETURN json_build_object('success', false, 'error', 'You are not authorized to update this order.');
  END IF;

  -- Perform the update
  UPDATE orders
  SET status = p_status,
      updated_at = NOW()
  WHERE id = p_order_id
  RETURNING * INTO v_updated_order;

  IF NOT FOUND THEN
    RETURN json_build_object('success', false, 'error', 'Order not found.');
  END IF;

  RETURN json_build_object('success', true, 'order', row_to_json(v_updated_order));
END;
$$ LANGUAGE plpgsql;
