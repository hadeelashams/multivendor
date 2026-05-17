// Authentication utility functions for seller registration and login

import { supabase } from '@/lib/supabase/client'

export interface RegistrationData {
  fullName: string
  email: string
  password: string
  confirmPassword: string
  phone: string
  businessName: string
  businessDescription: string
  address: string
  city: string
  state: string
  country: string
  pincode: string
}

export interface CustomerRegistrationData {
  fullName: string
  email: string
  password: string
  confirmPassword: string
  phone?: string
}

export interface LoginData {
  email: string
  password: string
}

/**
 * Register a new seller account
 * 1. Create auth user with email and password
 * 2. Insert profile with role = 'seller'
 * 3. Insert seller_profile with business information
 */
export async function registerSeller(data: RegistrationData) {
  try {
    // Validate passwords match
    if (data.password !== data.confirmPassword) {
      return {
        success: false,
        error: 'Passwords do not match',
      }
    }

    // Step 1: Sign up user with Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: data.email,
      password: data.password,
    })

    if (authError || !authData.user) {
      return {
        success: false,
        error: authError?.message || 'Failed to create account',
      }
    }

    const userId = authData.user.id

    // Step 2 & 3: Use database function to create profiles
    // This bypasses RLS policies by using a SECURITY DEFINER function
    const { data: profileResult, error: profileError } = await supabase.rpc(
      'create_seller_profile',
      {
        p_user_id: userId,
        p_full_name: data.fullName,
        p_email: data.email,
        p_phone: data.phone,
        p_business_name: data.businessName,
        p_business_description: data.businessDescription,
        p_address: data.address,
        p_city: data.city,
        p_state: data.state,
        p_country: data.country,
        p_pincode: data.pincode,
      }
    )

    if (profileError) {
      console.error('Profile creation error:', profileError)
      return {
        success: false,
        error: `Failed to create profile: ${profileError.message}`,
      }
    }

    if (!profileResult?.success) {
      console.error('Profile result:', profileResult)
      return {
        success: false,
        error: 'Failed to create seller profile',
      }
    }

    return {
      success: true,
      message: 'Seller account created successfully',
      userId,
    }
  } catch (error) {
    console.error('Registration error:', error)
    return {
      success: false,
      error: 'An unexpected error occurred during registration',
    }
  }
}

/**
 * Login seller with email and password
 * 1. Authenticate user with Supabase Auth
 * 2. Verify profile role is 'seller'
 */
export async function loginSeller(data: LoginData) {
  try {
    // Step 1: Sign in with email and password
    const { data: authData, error: authError } =
      await supabase.auth.signInWithPassword({
        email: data.email,
        password: data.password,
      })

    if (authError || !authData.user) {
      return {
        success: false,
        error: 'Invalid email or password',
      }
    }

    const userId = authData.user.id

    // Step 2: Verify user is a seller
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', userId)
      .single()

    if (profileError || !profile) {
      return {
        success: false,
        error: 'User profile not found',
      }
    }

    if (profile.role !== 'seller') {
      // Sign out if not a seller
      await supabase.auth.signOut()
      return {
        success: false,
        error: 'This account is not authorized as a seller',
      }
    }

    return {
      success: true,
      message: 'Login successful',
      userId,
    }
  } catch (error) {
    console.error('Login error:', error)
    return {
      success: false,
      error: 'An unexpected error occurred during login',
    }
  }
}

/**
 * Register a new customer account
 */
export async function registerCustomer(data: CustomerRegistrationData) {
  try {
    if (data.password !== data.confirmPassword) {
      return { success: false, error: 'Passwords do not match' }
    }

    // Sign up with metadata - the database trigger will handle profile creation
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: data.email,
      password: data.password,
      options: {
        data: {
          full_name: data.fullName,
          role: 'customer',
        }
      }
    })

    if (authError || !authData.user) {
      return { success: false, error: authError?.message || 'Failed to create account' }
    }

    return { success: true, message: 'Account created successfully!', userId: authData.user.id }
  } catch (error) {
    console.error('Registration error:', error)
    return { success: false, error: 'An unexpected error occurred' }
  }
}

/**
 * Login customer
 */
export async function loginCustomer(data: LoginData) {
  try {
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: data.email,
      password: data.password,
    })

    if (authError || !authData.user) {
      return { success: false, error: 'Invalid email or password' }
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', authData.user.id)
      .single()

    if (profileError || !profile) {
      return { success: false, error: 'Profile not found' }
    }

    if (profile.role !== 'customer') {
      await supabase.auth.signOut()
      return { success: false, error: 'This account is not a customer account' }
    }

    return { success: true, userId: authData.user.id }
  } catch (error) {
    console.error('Customer login error:', error)
    return { success: false, error: 'An unexpected error occurred' }
  }
}

/**
 * Get current seller information
 */
export async function getCurrentSeller() {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return {
        success: false,
        error: 'Not authenticated',
      }
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single()

    if (profileError) {
      return {
        success: false,
        error: 'Failed to fetch profile',
      }
    }

    const { data: sellerProfile, error: sellerError } = await supabase
      .from('seller_profiles')
      .select('*')
      .eq('user_id', user.id)
      .single()

    if (sellerError) {
      // Auto-heal missing seller profiles for manually inserted or mismatched accounts
      if (profile && profile.role === 'seller') {
        console.log(`Auto-creating missing seller profile for user: ${user.id}`);
        const { data: newSellerProfile, error: createError } = await supabase
          .from('seller_profiles')
          .insert({
            user_id: user.id,
            business_name: `${profile.full_name}'s Store`,
            business_description: 'Welcome to my store! Please edit your business details in the profile modal.',
            address: 'Default Address',
            city: 'Default City',
            state: 'Default State',
            country: 'Default Country',
            pincode: '000000'
          })
          .select()
          .single()

        if (!createError && newSellerProfile) {
          return {
            success: true,
            profile,
            sellerProfile: newSellerProfile,
          }
        } else {
          console.error('Failed to auto-create seller profile:', createError);
        }
      }

      return {
        success: false,
        error: 'Failed to fetch seller profile',
      }
    }

    return {
      success: true,
      profile,
      sellerProfile,
    }
  } catch (error) {
    console.error('Error fetching seller:', error)
    return {
      success: false,
      error: 'An unexpected error occurred',
    }
  }
}

/**
 * Get current customer information
 */
export async function getCurrentCustomer() {
  try {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { success: false, error: 'Not authenticated' }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single()

    if (profileError || profile.role !== 'customer') {
      return { success: false, error: 'Customer profile not found' }
    }

    return { success: true, profile }
  } catch (error) {
    return { success: false, error: 'An unexpected error occurred' }
  }
}

/**
 * Logout seller
 */
export async function logoutSeller() {
  try {
    const { error } = await supabase.auth.signOut()

    if (error) {
      return {
        success: false,
        error: 'Failed to logout',
      }
    }

    return {
      success: true,
      message: 'Logout successful',
    }
  } catch (error) {
    console.error('Logout error:', error)
    return {
      success: false,
      error: 'An unexpected error occurred during logout',
    }
  }
}
