import { supabase } from './client'

export interface Review {
  id: string
  product_id: string
  user_id: string
  rating: number
  comment: string
  created_at: string
  updated_at: string
  profiles?: {
    full_name: string
    avatar_url: string | null
  }
  product_name?: string
}

/**
 * Fetches all reviews for a specific product, joining with profiles
 */
export async function getProductReviews(productId: string) {
  try {
    // 1. Fetch reviews for the product
    const { data: reviewsData, error: reviewsError } = await supabase
      .from('reviews')
      .select('id, product_id, user_id, rating, comment, created_at, updated_at')
      .eq('product_id', productId)
      .order('created_at', { ascending: false })

    if (reviewsError) throw reviewsError
    if (!reviewsData || reviewsData.length === 0) return { success: true, reviews: [] }

    // 2. Get unique user IDs and fetch their profiles
    const userIds = [...new Set(reviewsData.map((r: any) => r.user_id))]
    
    const { data: profilesData, error: profilesError } = await supabase
      .from('profiles')
      .select('id, full_name')
      .in('id', userIds)

    if (profilesError) throw profilesError

    // 3. Create a map of user profiles for quick lookup
    const profilesMap = (profilesData || []).reduce((acc: any, profile: any) => {
      acc[profile.id] = profile
      return acc
    }, {})

    // 4. Combine reviews with their corresponding profiles
    const formattedReviews: Review[] = reviewsData.map((item: any) => {
      const profile = profilesMap[item.user_id]
      return {
        id: item.id,
        product_id: item.product_id,
        user_id: item.user_id,
        rating: item.rating,
        comment: item.comment,
        created_at: item.created_at,
        updated_at: item.updated_at,
        profiles: profile ? {
          full_name: profile.full_name || 'Verified Customer',
          avatar_url: null
        } : undefined
      }
    })

    return { success: true, reviews: formattedReviews }
  } catch (error: any) {
    console.error('Error fetching product reviews:', error.message || error, error.details || '')
    return { success: false, message: error.message || 'Failed to fetch reviews', reviews: [] }
  }
}

/**
 * Adds a new review for a product, using current authenticated customer
 */
export async function addReview(productId: string, rating: number, comment: string) {
  try {
    const { data: { user }, error: userError } = await supabase.auth.getUser()
    if (userError || !user) throw new Error('You must be logged in to submit a review')

    const { data, error } = await supabase
      .from('reviews')
      .insert({
        product_id: productId,
        user_id: user.id,
        rating,
        comment
      })
      .select()
      .single()

    if (error) {
      if (error.message.includes('violates row level security')) {
        throw new Error('You can only review items that you purchased and have been successfully delivered.')
      }
      throw error
    }

    return { success: true, review: data as any as Review }
  } catch (error: any) {
    console.error('Error adding review:', error.message || error, error.details || '')
    return { success: false, message: error.message || 'Failed to submit review' }
  }
}

/**
 * Checks if the logged-in customer is eligible to write a review for a product
 */
export async function canUserReviewProduct(productId: string) {
  try {
    const { data: { user }, error: userError } = await supabase.auth.getUser()
    if (userError || !user) return { success: true, canReview: false }

    const { data, error } = await supabase
      .from('order_items')
      .select(`
        id,
        orders!inner (
          status,
          user_id
        )
      `)
      .eq('product_id', productId)
      .eq('orders.user_id', user.id)
      .eq('orders.status', 'delivered')

    if (error) throw error
    return { success: true, canReview: (data && data.length > 0) }
  } catch (error: any) {
    console.error('Error checking review eligibility:', error.message || error, error.details || '')
    return { success: false, canReview: false }
  }
}

/**
 * Fetches all reviews left on a seller's products for the seller dashboard
 */
export async function getSellerProductReviews(sellerId: string) {
  try {
    // 1. Fetch seller's product IDs first
    const { data: products, error: productsError } = await supabase
      .from('products')
      .select('id, name')
      .eq('seller_id', sellerId)

    if (productsError) throw productsError
    if (!products || products.length === 0) return { success: true, reviews: [] }

    const productIds = products.map(p => p.id)
    const productNames = products.reduce((acc: any, p) => {
      acc[p.id] = p.name
      return acc
    }, {})

    // 2. Fetch reviews matching these products (without join due to schema issues)
    const { data: reviewsData, error: reviewsError } = await supabase
      .from('reviews')
      .select('id, product_id, user_id, rating, comment, created_at, updated_at')
      .in('product_id', productIds)
      .order('created_at', { ascending: false })

    if (reviewsError) throw reviewsError
    if (!reviewsData || reviewsData.length === 0) return { success: true, reviews: [] }

    // 3. Get unique user IDs and fetch their profiles
    const userIds = [...new Set(reviewsData.map((r: any) => r.user_id))]
    
    const { data: profilesData, error: profilesError } = await supabase
      .from('profiles')
      .select('id, full_name')
      .in('id', userIds)

    if (profilesError) throw profilesError

    // 4. Create a map of user profiles for quick lookup
    const profilesMap = (profilesData || []).reduce((acc: any, profile: any) => {
      acc[profile.id] = profile
      return acc
    }, {})

    // 5. Combine reviews with their corresponding profiles and product names
    const reviewsWithProducts: Review[] = reviewsData.map((item: any) => {
      const profile = profilesMap[item.user_id]
      return {
        id: item.id,
        product_id: item.product_id,
        user_id: item.user_id,
        rating: item.rating,
        comment: item.comment,
        created_at: item.created_at,
        updated_at: item.updated_at,
        profiles: profile ? {
          full_name: profile.full_name || 'Verified Customer',
          avatar_url: null
        } : undefined,
        product_name: productNames[item.product_id] || 'Unknown Product'
      }
    })

    return { success: true, reviews: reviewsWithProducts }
  } catch (error: any) {
    console.error('Error fetching seller reviews:', error.message || error, error.details || '')
    return { success: false, message: error.message || 'Failed to fetch reviews', reviews: [] }
  }
}
