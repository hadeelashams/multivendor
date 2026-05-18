import { supabase } from './client'

export interface OrderInput {
  userId: string
  subtotal: number
  tax: number
  total: number
  paymentMethod: string
  address: {
    fullName: string
    phone: string
    street: string
    city: string
    state: string
    pincode: string
  }
  items: Array<{
    productId: string
    productName: string
    productPrice: number
    quantity: number
  }>
}

export async function createOrder(input: OrderInput) {
  try {
    // Generate order number
    const orderNumber = 'ORD-' + Math.floor(100000 + Math.random() * 900000)

    // 1. Create order
    const { data: orderData, error: orderError } = await supabase
      .from('orders')
      .insert({
        user_id: input.userId,
        order_number: orderNumber,
        subtotal: input.subtotal,
        tax: input.tax,
        total: input.total,
        payment_method: input.paymentMethod,
        status: 'pending'
      })
      .select()
      .single()

    if (orderError) throw orderError

    const orderId = orderData.id

    // 2. Insert shipping address
    const { error: addressError } = await supabase
      .from('shipping_addresses')
      .insert({
        user_id: input.userId,
        order_id: orderId,
        full_name: input.address.fullName,
        phone: input.address.phone,
        address_line_1: input.address.street,
        city: input.address.city,
        state: input.address.state,
        postal_code: input.address.pincode,
        country: 'India'
      })

    if (addressError) throw addressError

    // 3. Insert order items
    const orderItems = input.items.map(item => ({
      order_id: orderId,
      product_id: item.productId,
      product_name: item.productName,
      product_price: item.productPrice,
      quantity: item.quantity,
      subtotal: item.productPrice * item.quantity
    }))

    const { error: itemsError } = await supabase
      .from('order_items')
      .insert(orderItems)

    if (itemsError) throw itemsError

    return { success: true, orderId, orderNumber }
  } catch (error: any) {
    console.error('Error creating order:', error)
    return { success: false, message: error.message }
  }
}

export async function getOrders(userId: string) {
  try {
    const { data, error } = await supabase
      .from('orders')
      .select(`
        id,
        order_number,
        status,
        total,
        created_at,
        order_items (
          id,
          product_id,
          product_name,
          product_price,
          quantity,
          status,
          products (
            image_url
          )
        )
      `)
      .eq('user_id', userId)
      .order('created_at', { ascending: false })

    if (error) throw error
    return { success: true, orders: data || [] }
  } catch (error: any) {
    console.error('Error fetching orders:', error)
    return { success: false, message: error.message, orders: [] }
  }
}

export async function getSellerOrders(sellerId: string) {
  try {
    // Get seller products first
    const { data: products, error: productsError } = await supabase
      .from('products')
      .select('id')
      .eq('seller_id', sellerId)
      
    if (productsError) throw productsError
    if (!products || products.length === 0) {
      return { success: true, orders: [] }
    }
    
    const productIds = products.map(p => p.id)
    console.log(`📊 Seller ${sellerId} has ${productIds.length} products:`, productIds)
    
    // Fetch ALL order items with these product ids (without nested join)
    const { data: orderItems, error: itemsError } = await supabase
      .from('order_items')
      .select('*')
      .in('product_id', productIds)
      .order('order_id', { ascending: true })

    console.log(`📦 Fetched ${orderItems?.length || 0} order items for these products`, orderItems?.map(item => ({ product: item.product_name, order_id: item.order_id })))

    if (itemsError) throw itemsError
    if (!orderItems || orderItems.length === 0) {
      return { success: true, orders: [] }
    }

    // Get unique order IDs
    const orderIds = Array.from(new Set(orderItems.map((item: any) => item.order_id).filter(Boolean))) as string[]
    console.log(`🔍 Found ${orderIds.length} unique orders:`, orderIds)
    
    // Fetch orders separately
    const { data: orders, error: ordersError } = await supabase
      .from('orders')
      .select('id, order_number, status, created_at, payment_method')
      .in('id', orderIds)

    if (ordersError) throw ordersError
    
    const ordersMap2 = (orders || []).reduce((acc: any, order: any) => {
      acc[order.id] = order
      return acc
    }, {})
    
    // Fetch shipping addresses
    const { data: addresses, error: addressesError } = await supabase
      .from('shipping_addresses')
      .select('order_id, full_name, phone, address_line_1, city, state, postal_code')
      .in('order_id', orderIds)

    if (addressesError) {
      console.warn('Addresses error (continuing without addresses):', addressesError)
    }

    const addressMap = (addresses || []).reduce((acc: any, addr: any) => {
      acc[addr.order_id] = addr
      return acc
    }, {})

    // Fetch product images
    const productIdsList = Array.from(new Set(orderItems.map((item: any) => item.product_id).filter(Boolean))) as string[]
    
    const { data: productImages, error: imagesError } = await supabase
      .from('product_images')
      .select('product_id, image_url')
      .in('product_id', productIdsList)

    if (imagesError) {
      console.warn('Images error (continuing without images):', imagesError)
    }

    const imageMap = (productImages || []).reduce((acc: any, img: any) => {
      if (!acc[img.product_id]) {
        acc[img.product_id] = []
      }
      acc[img.product_id].push(img.image_url)
      return acc
    }, {})

    // Group by order
    const ordersMapByOrderId: { [key: string]: any } = {}
    orderItems?.forEach((item: any) => {
      const order: any = ordersMap2[item.order_id]
      if (!order) {
        console.warn(`⚠️ Order ${item.order_id} not found for item ${item.product_name}`)
        return
      }
      
      if (!ordersMapByOrderId[order.id]) {
        ordersMapByOrderId[order.id] = {
          id: order.id,
          order_number: order.order_number,
          status: order.status,
          created_at: order.created_at,
          payment_method: order.payment_method,
          shipping_address: addressMap[order.id] || null,
          items: []
        }
      }

      ordersMapByOrderId[order.id].items.push({
        id: item.id,
        product_id: item.product_id,
        product_name: item.product_name,
        product_price: item.product_price,
        quantity: item.quantity,
        subtotal: item.subtotal,
        images: imageMap[item.product_id] || []
      })
      
      console.log(`✅ Added item "${item.product_name}" (qty: ${item.quantity}) to order ${order.order_number}. Total items in order: ${ordersMapByOrderId[order.id].items.length}`)
    })

    const sortedOrders = Object.values(ordersMapByOrderId).sort((a: any, b: any) => 
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    )
    
    console.log(`✨ Final: ${sortedOrders.length} orders:`, sortedOrders.map(o => ({ order: o.order_number, itemCount: o.items.length, items: o.items.map((i: any) => i.product_name) })))

    return { success: true, orders: sortedOrders }
  } catch (error: any) {
    console.error('Error fetching seller orders:', error.message, error.details, error.hint, error)
    return { success: false, message: error.message || 'Unknown error', orders: [] }
  }
}

export async function updateOrderStatus(orderId: string, status: string) {
  try {
    const { data, error } = await supabase
      .from('orders')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', orderId)
      .select()
      .single()

    if (error) {
      console.error('Supabase error updating order status - Code:', error.code)
      console.error('Supabase error updating order status - Message:', error.message)
      console.error('Supabase error updating order status - Details:', error.details)
      console.error('Supabase error updating order status - Hint:', error.hint)
      throw new Error(error.message || error.code || JSON.stringify(error) || 'Failed to update order status')
    }

    if (!data) {
      throw new Error('No data returned from update operation')
    }

    return { success: true, order: data }
  } catch (error: any) {
    const errorMessage = error?.message || error?.error_description || JSON.stringify(error) || 'Unknown error'
    console.error('Error updating order status:', errorMessage)
    return { success: false, message: errorMessage }
  }
}

// New function: Update only the items belonging to a specific seller in an order
// This prevents one seller from changing status of another seller's items
export async function updateSellerOrderItemsStatus(orderId: string, sellerId: string, newStatus: string) {
  try {
    console.log(`🔄 Updating order items status for seller ${sellerId} in order ${orderId}`)
    
    // Step 1: Get seller's product IDs
    const { data: sellerProducts, error: productsError } = await supabase
      .from('products')
      .select('id')
      .eq('seller_id', sellerId)

    if (productsError) throw productsError
    if (!sellerProducts || sellerProducts.length === 0) {
      throw new Error('Seller has no products')
    }

    const sellerProductIds = sellerProducts.map(p => p.id)
    console.log(`📦 Seller has ${sellerProductIds.length} products`)

    // Step 2: Update only the order_items that belong to this seller's products
    const { data: updatedItems, error: updateError } = await supabase
      .from('order_items')
      .update({ status: newStatus })
      .eq('order_id', orderId)
      .in('product_id', sellerProductIds)
      .select()

    if (updateError) throw updateError
    
    console.log(`✅ Updated ${updatedItems?.length || 0} items to status: ${newStatus}`)

    // Step 3: Calculate the aggregated order status based on all items
    // Get all items in this order to determine overall order status
    const { data: allOrderItems, error: fetchError } = await supabase
      .from('order_items')
      .select('status')
      .eq('order_id', orderId)

    if (fetchError) throw fetchError

    // Determine the most critical status (higher priority status)
    let aggregatedStatus = 'pending'
    if (allOrderItems && allOrderItems.length > 0) {
      const statuses = allOrderItems.map(item => item.status)
      
      // Priority: pending > cancelled > processing > shipped > delivered
      if (statuses.includes('cancelled')) aggregatedStatus = 'cancelled'
      else if (statuses.includes('pending')) aggregatedStatus = 'pending'
      else if (statuses.includes('processing')) aggregatedStatus = 'processing'
      else if (statuses.includes('shipped')) aggregatedStatus = 'shipped'
      else if (statuses.every(s => s === 'delivered')) aggregatedStatus = 'delivered'
      else aggregatedStatus = 'processing' // default for mixed statuses
    }

    console.log(`📊 Aggregated order status: ${aggregatedStatus} (from items: ${allOrderItems?.map(i => i.status).join(', ')})`)

    // Step 4: Update the parent order's status with aggregated status
    const { data: updatedOrder, error: orderError } = await supabase
      .from('orders')
      .update({ status: aggregatedStatus, updated_at: new Date().toISOString() })
      .eq('id', orderId)
      .select()
      .single()

    if (orderError) throw orderError

    return { success: true, order: updatedOrder, updatedItems }
  } catch (error: any) {
    const errorMessage = error?.message || error?.error_description || JSON.stringify(error) || 'Unknown error'
    console.error('Error updating seller order items status:', errorMessage)
    return { success: false, message: errorMessage }
  }
}
