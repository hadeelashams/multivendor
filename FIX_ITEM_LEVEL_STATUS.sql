-- ========================================
-- FIX: Add Item-Level Status Tracking
-- ========================================
-- Problem: When one seller changes order status, it affects ALL items in the order, 
-- including items from other sellers
-- Solution: Add status field to order_items table for independent item tracking

-- STEP 1: Add status column to order_items table
ALTER TABLE order_items 
ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'pending';

-- STEP 2: Add index for faster queries
CREATE INDEX IF NOT EXISTS idx_order_items_status ON order_items(status);

-- STEP 3: Backfill existing order_items with status from their parent orders
UPDATE order_items 
SET status = orders.status 
FROM orders 
WHERE order_items.order_id = orders.id;

-- STEP 4: Add RLS policy for item status updates
DROP POLICY IF EXISTS "Sellers can update status of order items for their products" ON order_items;

CREATE POLICY "Sellers can update status of order items for their products"
  ON order_items FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM products
      WHERE products.id = order_items.product_id
      AND products.seller_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM products
      WHERE products.id = order_items.product_id
      AND products.seller_id = auth.uid()
    )
  );

-- STEP 5: Update the constraint on order_items status column
ALTER TABLE order_items 
ADD CONSTRAINT check_item_status CHECK (status IN ('pending', 'processing', 'shipped', 'delivered', 'cancelled'));
