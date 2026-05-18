-- Fix: Allow public/customers to view product images
-- Problem: Customers couldn't view product images because RLS policy only allowed sellers

-- Drop the old policy if needed
DROP POLICY IF EXISTS "Public can view product images" ON product_images;
DROP POLICY IF EXISTS "Anyone can view product images" ON product_images;

-- Create new policy to allow everyone to view product images
-- This allows both authenticated customers and anonymous users to see all product images
CREATE POLICY "Anyone can view product images"
  ON product_images FOR SELECT
  USING (true);

-- Note: The existing INSERT and DELETE policies for sellers remain unchanged
-- Sellers can still insert and delete their own product images
