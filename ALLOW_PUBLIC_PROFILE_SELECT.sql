-- Migration: Allow public SELECT on the profiles table
-- This allows other customers and sellers to see review authors' names and avatars.
-- Note: Insert, Update, and Delete actions remain strictly restricted to the profile owner.

-- Drop existing restrictive select policy if it exists
DROP POLICY IF EXISTS "Users can view their own profile" ON profiles;

-- Create new open select policy for profiles
CREATE POLICY "Anyone can view profiles"
  ON profiles FOR SELECT
  USING (true);
