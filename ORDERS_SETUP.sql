-- Migration: Add Orders Table
-- Run this migration in Supabase to enable checkout and order management

-- ============================================
-- STEP 1: Create Orders Table
-- ============================================
CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  order_number VARCHAR(50) NOT NULL UNIQUE,
  status VARCHAR(50) NOT NULL DEFAULT 'pending',
  subtotal DECIMAL(10, 2) NOT NULL,
  shipping_cost DECIMAL(10, 2) NOT NULL DEFAULT 0,
  tax DECIMAL(10, 2) NOT NULL,
  total DECIMAL(10, 2) NOT NULL,
  payment_method VARCHAR(50) NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- ============================================
-- STEP 2: Create Order Items Table
-- ============================================
CREATE TABLE IF NOT EXISTS order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  product_name VARCHAR(255) NOT NULL,
  product_price DECIMAL(10, 2) NOT NULL,
  quantity INTEGER NOT NULL,
  subtotal DECIMAL(10, 2) NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- ============================================
-- STEP 3: Create Shipping Address Table
-- ============================================
CREATE TABLE IF NOT EXISTS shipping_addresses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
  full_name VARCHAR(255) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  address_line_1 VARCHAR(255) NOT NULL,
  address_line_2 VARCHAR(255),
  city VARCHAR(100) NOT NULL,
  state VARCHAR(100) NOT NULL,
  postal_code VARCHAR(20) NOT NULL,
  country VARCHAR(100) NOT NULL DEFAULT 'India',
  is_default BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW()
);

-- ============================================
-- STEP 4: Create Indexes for Performance
-- ============================================
CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product_id ON order_items(product_id);

CREATE INDEX IF NOT EXISTS idx_shipping_user_id ON shipping_addresses(user_id);
CREATE INDEX IF NOT EXISTS idx_shipping_order_id ON shipping_addresses(order_id);

-- ============================================
-- STEP 5: Enable RLS (Row Level Security)
-- ============================================
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE shipping_addresses ENABLE ROW LEVEL SECURITY;

-- ============================================
-- STEP 5.25: Helper Functions (SECURITY DEFINER to prevent infinite recursion)
-- ============================================
CREATE OR REPLACE FUNCTION get_order_owner(order_uuid UUID)
RETURNS UUID
SECURITY DEFINER
AS $$
  SELECT user_id FROM orders WHERE id = order_uuid;
$$ LANGUAGE sql;

CREATE OR REPLACE FUNCTION is_seller_order(order_uuid UUID, seller_uuid UUID)
RETURNS BOOLEAN
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 FROM order_items
    JOIN products ON order_items.product_id = products.id
    WHERE order_items.order_id = order_uuid
    AND products.seller_id = seller_uuid
  );
$$ LANGUAGE sql;

-- ============================================
-- STEP 5.5: Drop Existing Policies if they exist (Enables Re-runnability)
-- ============================================
DROP POLICY IF EXISTS "Users can view their own orders" ON orders;
DROP POLICY IF EXISTS "Sellers can view orders containing their products" ON orders;
DROP POLICY IF EXISTS "Sellers can update status of orders containing their products" ON orders;
DROP POLICY IF EXISTS "Users can insert their own orders" ON orders;

DROP POLICY IF EXISTS "Users can view their own order items" ON order_items;
DROP POLICY IF EXISTS "Sellers can view order items for their products" ON order_items;
DROP POLICY IF EXISTS "Users can insert their own order items" ON order_items;

DROP POLICY IF EXISTS "Users can view their own shipping addresses" ON shipping_addresses;
DROP POLICY IF EXISTS "Sellers can view shipping addresses for their orders" ON shipping_addresses;
DROP POLICY IF EXISTS "Users can insert their own shipping addresses" ON shipping_addresses;
DROP POLICY IF EXISTS "Users can update their own shipping addresses" ON shipping_addresses;
DROP POLICY IF EXISTS "Users can delete their own shipping addresses" ON shipping_addresses;

-- ============================================
-- STEP 6: Create RLS Policies for Orders
-- ============================================
CREATE POLICY "Users can view their own orders"
  ON orders FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Sellers can view orders containing their products"
  ON orders FOR SELECT
  USING (is_seller_order(id, auth.uid()));

CREATE POLICY "Sellers can update status of orders containing their products"
  ON orders FOR UPDATE
  USING (is_seller_order(id, auth.uid()));

CREATE POLICY "Users can insert their own orders"
  ON orders FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- ============================================
-- STEP 7: Create RLS Policies for Order Items
-- ============================================
CREATE POLICY "Users can view their own order items"
  ON order_items FOR SELECT
  USING (auth.uid() = get_order_owner(order_id));

CREATE POLICY "Sellers can view order items for their products"
  ON order_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM products
      WHERE products.id = order_items.product_id
      AND products.seller_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert their own order items"
  ON order_items FOR INSERT
  WITH CHECK (auth.uid() = get_order_owner(order_id));

-- ============================================
-- STEP 8: Create RLS Policies for Shipping Addresses
-- ============================================
CREATE POLICY "Users can view their own shipping addresses"
  ON shipping_addresses FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Sellers can view shipping addresses for their orders"
  ON shipping_addresses FOR SELECT
  USING (is_seller_order(order_id, auth.uid()));

CREATE POLICY "Users can insert their own shipping addresses"
  ON shipping_addresses FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own shipping addresses"
  ON shipping_addresses FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own shipping addresses"
  ON shipping_addresses FOR DELETE
  USING (auth.uid() = user_id);
