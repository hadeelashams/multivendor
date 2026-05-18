-- Fix: Ensure sellers can view ALL their order items correctly
-- Problem: RLS policies might be blocking some items from showing

-- Drop problematic policies
DROP POLICY IF EXISTS "Sellers can view order items for their products" ON order_items;

-- Recreate with clearer logic
CREATE POLICY "Sellers can view order items for their products"
  ON order_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM products
      WHERE products.id = order_items.product_id
      AND products.seller_id = auth.uid()
    )
  );

-- Also ensure basic user access
DROP POLICY IF EXISTS "Users can view their own order items" ON order_items;

CREATE POLICY "Users can view their own order items"
  ON order_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM orders
      WHERE orders.id = order_items.order_id
      AND orders.user_id = auth.uid()
    )
  );
