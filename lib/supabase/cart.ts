import { supabase } from './client'

// ============ CART FUNCTIONS ============

export async function addToCart(userId: string, productId: string, quantity: number = 1) {
  try {
    // Check if product already in cart
    const { data: existingItem } = await supabase
      .from('cart')
      .select('id, quantity')
      .eq('user_id', userId)
      .eq('product_id', productId)
      .single()

    if (existingItem) {
      // Update quantity if already exists
      const { data, error } = await supabase
        .from('cart')
        .update({ quantity: existingItem.quantity + quantity })
        .eq('id', existingItem.id)
        .select()
        .single()

      if (error) throw error
      return { success: true, message: 'Product quantity updated', item: data }
    } else {
      // Add new item to cart
      const { data, error } = await supabase
        .from('cart')
        .insert({
          user_id: userId,
          product_id: productId,
          quantity: quantity
        })
        .select()
        .single()

      if (error) throw error
      return { success: true, message: 'Product added to cart', item: data }
    }
  } catch (error: any) {
    console.error('Error adding to cart:', error)
    return { success: false, message: error.message }
  }
}

export async function getCart(userId: string) {
  try {
    const { data, error } = await supabase
      .from('cart')
      .select(`
        id,
        quantity,
        products (
          id,
          name,
          price,
          image_url,
          stock
        )
      `)
      .eq('user_id', userId)

    if (error) throw error
    return { success: true, items: data || [] }
  } catch (error: any) {
    console.error('Error fetching cart:', error)
    return { success: false, message: error.message, items: [] }
  }
}

export async function removeFromCart(userId: string, cartItemId: string) {
  try {
    const { error } = await supabase
      .from('cart')
      .delete()
      .eq('id', cartItemId)
      .eq('user_id', userId)

    if (error) throw error
    return { success: true, message: 'Item removed from cart' }
  } catch (error: any) {
    console.error('Error removing from cart:', error)
    return { success: false, message: error.message }
  }
}

export async function updateCartQuantity(userId: string, cartItemId: string, quantity: number) {
  try {
    const { data, error } = await supabase
      .from('cart')
      .update({ quantity })
      .eq('id', cartItemId)
      .eq('user_id', userId)
      .select()
      .single()

    if (error) throw error
    return { success: true, item: data }
  } catch (error: any) {
    console.error('Error updating cart quantity:', error)
    return { success: false, message: error.message }
  }
}

export async function clearCart(userId: string) {
  try {
    const { error } = await supabase
      .from('cart')
      .delete()
      .eq('user_id', userId)

    if (error) throw error
    return { success: true, message: 'Cart cleared' }
  } catch (error: any) {
    console.error('Error clearing cart:', error)
    return { success: false, message: error.message }
  }
}

// ============ WISHLIST FUNCTIONS ============

export async function addToWishlist(userId: string, productId: string) {
  try {
    // Check if product already in wishlist
    const { data: existingItem } = await supabase
      .from('wishlist')
      .select('id')
      .eq('user_id', userId)
      .eq('product_id', productId)
      .single()

    if (existingItem) {
      return { success: false, message: 'Product already in wishlist' }
    }

    const { data, error } = await supabase
      .from('wishlist')
      .insert({
        user_id: userId,
        product_id: productId
      })
      .select()
      .single()

    if (error) throw error
    return { success: true, message: 'Product added to wishlist', item: data }
  } catch (error: any) {
    console.error('Error adding to wishlist:', error)
    return { success: false, message: error.message }
  }
}

export async function getWishlist(userId: string) {
  try {
    const { data, error } = await supabase
      .from('wishlist')
      .select(`
        id,
        products (
          id,
          name,
          price,
          image_url,
          category,
          description,
          stock
        )
      `)
      .eq('user_id', userId)

    if (error) throw error
    return { success: true, items: data || [] }
  } catch (error: any) {
    console.error('Error fetching wishlist:', error)
    return { success: false, message: error.message, items: [] }
  }
}

export async function removeFromWishlist(userId: string, wishlistItemId: string) {
  try {
    const { error } = await supabase
      .from('wishlist')
      .delete()
      .eq('id', wishlistItemId)
      .eq('user_id', userId)

    if (error) throw error
    return { success: true, message: 'Item removed from wishlist' }
  } catch (error: any) {
    console.error('Error removing from wishlist:', error)
    return { success: false, message: error.message }
  }
}

export async function checkInWishlist(userId: string, productId: string) {
  try {
    const { data, error } = await supabase
      .from('wishlist')
      .select('id')
      .eq('user_id', userId)
      .eq('product_id', productId)
      .single()

    if (error && error.code !== 'PGRST116') throw error
    return { success: true, inWishlist: !!data }
  } catch (error: any) {
    console.error('Error checking wishlist:', error)
    return { success: false, inWishlist: false }
  }
}

export async function clearWishlist(userId: string) {
  try {
    const { error } = await supabase
      .from('wishlist')
      .delete()
      .eq('user_id', userId)

    if (error) throw error
    return { success: true, message: 'Wishlist cleared' }
  } catch (error: any) {
    console.error('Error clearing wishlist:', error)
    return { success: false, message: error.message }
  }
}
