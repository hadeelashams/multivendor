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

/**
 * New: Server-side seller order items status update (item-level)
 * Only updates items belonging to the authenticated seller
 * Prevents one seller from changing another seller's items' status
 */
export async function updateSellerOrderItemsStatusServer(orderId: string, status: string) {
  try {
    const supabase = await createClient()
    
    // Fetch authenticated user to verify session context
    const { data: { user }, error: userErr } = await supabase.auth.getUser()
    
    if (userErr || !user) {
      console.error('🔐 Session error inside server action:', userErr)
      return { success: false, error: 'Unauthorized: Please log in as a seller' }
    }

    const sellerId = user.id
    console.log(`🔐 Server Action - Updating items status to: ${status}, for order: ${orderId}, by seller: ${sellerId}`)

    // Step 1: Get seller's product IDs
    const { data: sellerProducts, error: productsError } = await supabase
      .from('products')
      .select('id')
      .eq('seller_id', sellerId)

    if (productsError) {
      console.error('🔐 Error fetching seller products:', productsError)
      return { success: false, error: productsError.message }
    }

    if (!sellerProducts || sellerProducts.length === 0) {
      console.error('🔐 Seller has no products')
      return { success: false, error: 'Seller has no products' }
    }

    const sellerProductIds = sellerProducts.map(p => p.id)
    console.log(`🔐 Seller has ${sellerProductIds.length} products`)

    // Step 2: Update only the order_items that belong to this seller's products
    const { data: updatedItems, error: updateError } = await supabase
      .from('order_items')
      .update({ status: status })
      .eq('order_id', orderId)
      .in('product_id', sellerProductIds)
      .select()

    if (updateError) {
      console.error('🔐 Error updating items:', updateError)
      return { success: false, error: updateError.message }
    }
    
    console.log(`🔐 Updated ${updatedItems?.length || 0} items to status: ${status}`)

    // Step 3: Get all items in this order to determine overall order status
    const { data: allOrderItems, error: fetchError } = await supabase
      .from('order_items')
      .select('status')
      .eq('order_id', orderId)

    if (fetchError) {
      console.error('🔐 Error fetching all order items:', fetchError)
      return { success: false, error: fetchError.message }
    }

    // Determine the most critical status (higher priority status)
    let aggregatedStatus = 'pending'
    if (allOrderItems && allOrderItems.length > 0) {
      const statuses = allOrderItems.map((item: any) => item.status)
      
      // Priority: pending > cancelled > processing > shipped > delivered
      if (statuses.includes('cancelled')) aggregatedStatus = 'cancelled'
      else if (statuses.includes('pending')) aggregatedStatus = 'pending'
      else if (statuses.includes('processing')) aggregatedStatus = 'processing'
      else if (statuses.includes('shipped')) aggregatedStatus = 'shipped'
      else if (statuses.every((s: string) => s === 'delivered')) aggregatedStatus = 'delivered'
      else aggregatedStatus = 'processing' // default for mixed statuses
    }

    console.log(`🔐 Aggregated order status: ${aggregatedStatus}`)

    // Step 4: Update the parent order's status with aggregated status
    const { data: updatedOrder, error: orderError } = await supabase
      .from('orders')
      .update({ status: aggregatedStatus, updated_at: new Date().toISOString() })
      .eq('id', orderId)
      .select()
      .single()

    if (orderError) {
      console.error('🔐 Error updating order:', orderError)
      return { success: false, error: orderError.message }
    }

    console.log('🔐 ✅ Successfully updated order items and order status')
    return { success: true, order: updatedOrder, updatedItems: updatedItems }
  } catch (error: any) {
    console.error('🔐 Server action exception updating seller order items status:', error)
    return { success: false, error: error?.message || 'Unknown error occurred' }
  }
}

