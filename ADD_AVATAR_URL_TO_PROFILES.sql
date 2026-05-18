-- Migration: Add avatar_url column to profiles table
-- This resolves the select error: "column profiles.avatar_url does not exist"

ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS avatar_url TEXT;
