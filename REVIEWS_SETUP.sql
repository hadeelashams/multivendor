-- Migration: Add Reviews Table with Purchase Validation
-- Run this migration in your Supabase SQL Editor to enable reviews

-- ============================================
-- STEP 1: Create Reviews Table
-- ============================================
CREATE TABLE IF NOT EXISTS reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- ============================================
-- STEP 2: Create Indexes for Performance
-- ============================================
CREATE INDEX IF NOT EXISTS idx_reviews_product_id ON reviews(product_id);
CREATE INDEX IF NOT EXISTS idx_reviews_user_id ON reviews(user_id);
CREATE INDEX IF NOT EXISTS idx_reviews_created_at ON reviews(created_at DESC);

-- ============================================
-- STEP 3: Enable RLS (Row Level Security)
-- ============================================
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;

-- ============================================
-- STEP 4: Drop Existing Policies (Re-runnable)
-- ============================================
DROP POLICY IF EXISTS "Anyone can view reviews" ON reviews;
DROP POLICY IF EXISTS "Users can insert reviews for delivered products" ON reviews;
DROP POLICY IF EXISTS "Users can update their own reviews" ON reviews;
DROP POLICY IF EXISTS "Users can delete their own reviews" ON reviews;

-- ============================================
-- STEP 5: Create RLS Policies
-- ============================================

-- Policy 1: Anyone can view product reviews
CREATE POLICY "Anyone can view reviews"
  ON reviews FOR SELECT
  USING (true);

-- Policy 2: Users can only write reviews for products they purchased and have been delivered
CREATE POLICY "Users can insert reviews for delivered products"
  ON reviews FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM order_items
      JOIN orders ON order_items.order_id = orders.id
      WHERE orders.user_id = auth.uid()
      AND order_items.product_id = reviews.product_id
      AND orders.status = 'delivered'
    )
  );

-- Policy 3: Users can update their own reviews
CREATE POLICY "Users can update their own reviews"
  ON reviews FOR UPDATE
  USING (auth.uid() = user_id);

-- Policy 4: Users can delete their own reviews
CREATE POLICY "Users can delete their own reviews"
  ON reviews FOR DELETE
  USING (auth.uid() = user_id);
