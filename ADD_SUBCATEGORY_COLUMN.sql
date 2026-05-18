-- Migration: Add Subcategory column to Products table
-- Copy and run this script in your Supabase Dashboard SQL Editor (https://app.supabase.com)

ALTER TABLE products ADD COLUMN IF NOT EXISTS subcategory VARCHAR(255);

-- Create index on subcategory for performance
CREATE INDEX IF NOT EXISTS idx_products_subcategory ON products(subcategory);
