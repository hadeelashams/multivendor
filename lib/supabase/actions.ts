// Server-side registration action
// This bypasses RLS by using authenticated context on the server

'use server'

import { createClient } from '@/lib/supabase/server'
import type { RegistrationData } from './auth'

/**
 * Server-side registration function
 * Handles the full registration flow with proper authentication context
 */
export async function registerSellerAction(data: RegistrationData) {
  try {
    // Validate passwords match
    if (data.password !== data.confirmPassword) {
      return {
        success: false,
        error: 'Passwords do not match',
      }
    }

    const supabase = await createClient()

    // Step 1: Sign up user with Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: data.email,
      password: data.password,
      options: {
        data: {
          full_name: data.fullName,
          role: 'seller',
        }
      }
    })

    if (authError || !authData.user) {
      console.error('Auth error:', authError)
      return {
        success: false,
        error: authError?.message || 'Failed to create account',
      }
    }

    const userId = authData.user.id
    console.log('User created:', userId)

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
      console.error('Profile creation failed:', profileResult)
      return {
        success: false,
        error: profileResult?.error || 'Failed to create seller profile',
      }
    }

    console.log('Profile created successfully')

    return {
      success: true,
      message: 'Seller account created successfully',
      userId,
    }
  } catch (error) {
    console.error('Registration error:', error)
    return {
      success: false,
      error: `An unexpected error occurred: ${error instanceof Error ? error.message : 'Unknown error'}`,
    }
  }
}

/**
 * Server-side order status update action
 * Runs securely on Next.js server context using auth cookies
 */
export async function updateOrderStatusServer(orderId: string, status: string) {
  try {
    const supabase = await createClient()
    
    // Fetch authenticated user to verify session context
    const { data: { user }, error: userErr } = await supabase.auth.getUser()
    
    if (userErr || !user) {
      console.error('Session error inside server action:', userErr)
      return { success: false, error: 'Unauthorized: Please log in as a seller' }
    }

    console.log('Server Action - Updating status to:', status, 'for order:', orderId, 'by seller:', user.id)

    const { data: rpcData, error: rpcError } = await supabase.rpc(
      'update_order_status_by_seller',
      {
        p_order_id: orderId,
        p_status: status,
        p_seller_id: user.id
      }
    )

    if (rpcError) {
      console.error('RPC Error updating status:', rpcError)
      // Check if function doesn't exist (P0001 / 42883)
      if (rpcError.code === '42883') {
        return {
          success: false,
          error: 'Please execute the SQL migration in your Supabase SQL Editor. We created a migration script named UPDATE_ORDER_STATUS_FUNCTION.sql in your workspace root.'
        }
      }
      return { success: false, error: rpcError.message || 'Database error occurred' }
    }

    if (!rpcData || !rpcData.success) {
      return { success: false, error: rpcData?.error || 'Unauthorized or order not found' }
    }

    return { success: true, order: rpcData.order }
  } catch (error: any) {
    console.error('Server action exception updating order status:', error)
    return { success: false, error: error?.message || 'Unknown error occurred' }
  }
}

