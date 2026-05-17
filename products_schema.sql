-- Migration: Add Multiple Images Support to Products
-- Run this if you already have the products table and want to add multiple image support

-- ============================================
-- STEP 1: Drop existing RLS policies (if they exist)
-- ============================================
DROP POLICY IF EXISTS "Sellers can view their own products" ON products;
DROP POLICY IF EXISTS "Sellers can insert their own products" ON products;
DROP POLICY IF EXISTS "Sellers can update their own products" ON products;
DROP POLICY IF EXISTS "Sellers can delete their own products" ON products;

-- ============================================
-- STEP 2: Keep existing products table as is
-- (image_url stays as PRIMARY/THUMBNAIL image)
-- ============================================
-- No changes needed to products table structure

-- ============================================
-- STEP 3: Create product_images table for multiple images
-- ============================================
CREATE TABLE IF NOT EXISTS product_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW()
);

-- ============================================
-- STEP 4: Create indexes for performance
-- ============================================
CREATE INDEX IF NOT EXISTS idx_products_seller_id ON products(seller_id);
CREATE INDEX IF NOT EXISTS idx_products_status ON products(status);
CREATE INDEX IF NOT EXISTS idx_products_created_at ON products(created_at);
CREATE INDEX IF NOT EXISTS idx_product_images_product_id ON product_images(product_id);
CREATE INDEX IF NOT EXISTS idx_product_images_order ON product_images(product_id, display_order);

-- ============================================
-- STEP 5: Re-enable RLS on products table
-- ============================================
ALTER TABLE products ENABLE ROW LEVEL SECURITY;

-- ============================================
-- STEP 6: Create RLS policies for products
-- ============================================
CREATE POLICY "Sellers can view their own products"
  ON products FOR SELECT
  USING (auth.uid() = seller_id);

CREATE POLICY "Sellers can insert their own products"
  ON products FOR INSERT
  WITH CHECK (auth.uid() = seller_id);

CREATE POLICY "Sellers can update their own products"
  ON products FOR UPDATE
  USING (auth.uid() = seller_id);

CREATE POLICY "Sellers can delete their own products"
  ON products FOR DELETE
  USING (auth.uid() = seller_id);

-- ============================================
-- STEP 7: Enable RLS on product_images table
-- ============================================
ALTER TABLE product_images ENABLE ROW LEVEL SECURITY;

-- ============================================
-- STEP 8: Create RLS policies for product_images
-- ============================================
CREATE POLICY "Sellers can view their product images"
  ON product_images FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM products
      WHERE products.id = product_images.product_id
      AND products.seller_id = auth.uid()
    )
  );

CREATE POLICY "Sellers can insert product images"
  ON product_images FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM products
      WHERE products.id = product_images.product_id
      AND products.seller_id = auth.uid()
    )
  );

CREATE POLICY "Sellers can delete product images"
  ON product_images FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM products
      WHERE products.id = product_images.product_id
      AND products.seller_id = auth.uid()
    )
  );

-- ============================================
-- STEP 9: Grant permissions
-- ============================================
GRANT SELECT, INSERT, UPDATE, DELETE ON products TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON product_images TO authenticated;

-- ============================================
-- OPTIONAL: Setup Storage Bucket
-- ============================================
-- Run these steps in Supabase Dashboard:
-- 1. Go to Storage → Buckets
-- 2. Create new bucket named: "product_image"
-- 3. Make it PUBLIC
-- 4. Run these SQL policies:

-- CREATE POLICY "Sellers can upload product images"
--   ON storage.objects FOR INSERT
--   WITH CHECK (bucket_id = 'product_image' AND auth.uid() IS NOT NULL);

-- CREATE POLICY "Public can view product images"
--   ON storage.objects FOR SELECT
--   USING (bucket_id = 'product_image');
