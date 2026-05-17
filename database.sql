-- SQL Schema for Seller Authentication and Profile Management

-- Create profiles table
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  role TEXT DEFAULT 'seller',
  phone TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Create seller_profiles table
CREATE TABLE seller_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES profiles(id) ON DELETE CASCADE,
  business_name TEXT NOT NULL,
  business_description TEXT,
  address TEXT,
  city TEXT,
  state TEXT,
  country TEXT,
  pincode TEXT,
  gst_number TEXT,
  pan_number TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Create indexes for better query performance
CREATE INDEX idx_profiles_email ON profiles(email);
CREATE INDEX idx_profiles_role ON profiles(role);
CREATE INDEX idx_seller_profiles_user_id ON seller_profiles(user_id);

-- Enable RLS (Row Level Security)
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE seller_profiles ENABLE ROW LEVEL SECURITY;

-- RLS Policies for profiles
CREATE POLICY "Users can view their own profile"
  ON profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can insert their own profile"
  ON profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = id);

-- RLS Policies for seller_profiles
-- Allow anyone (authenticated or not) to view seller profiles
CREATE POLICY "Anyone can view seller profiles"
  ON seller_profiles FOR SELECT
  USING (true);

CREATE POLICY "Sellers can insert their own seller profile"
  ON seller_profiles FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Sellers can update their own seller profile"
  ON seller_profiles FOR UPDATE
  USING (auth.uid() = user_id);

-- Create RPC function to create seller profile (bypasses RLS policies)
CREATE OR REPLACE FUNCTION create_seller_profile(
  p_user_id UUID,
  p_full_name TEXT,
  p_email TEXT,
  p_phone TEXT,
  p_business_name TEXT,
  p_business_description TEXT,
  p_address TEXT,
  p_city TEXT,
  p_state TEXT,
  p_country TEXT,
  p_pincode TEXT
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_success BOOLEAN := FALSE;
BEGIN
  -- Insert into profiles table
  INSERT INTO profiles (id, full_name, email, role, phone)
  VALUES (p_user_id, p_full_name, p_email, 'seller', p_phone)
  ON CONFLICT (id) DO NOTHING;

  -- Insert into seller_profiles table
  INSERT INTO seller_profiles (user_id, business_name, business_description, address, city, state, country, pincode)
  VALUES (p_user_id, p_business_name, p_business_description, p_address, p_city, p_state, p_country, p_pincode)
  ON CONFLICT (user_id) DO NOTHING;

  v_success := TRUE;

  RETURN jsonb_build_object('success', v_success);
EXCEPTION WHEN OTHERS THEN
  RETURN jsonb_build_object('success', FALSE, 'error', SQLERRM);
END;
$$;
