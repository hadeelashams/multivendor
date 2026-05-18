-- Migration: Add Unique Constraint to Reviews Table
-- This prevents a customer from writing multiple reviews for the same product.

ALTER TABLE reviews 
ADD CONSTRAINT unique_user_product_review UNIQUE (product_id, user_id);
