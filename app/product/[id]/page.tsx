'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import Navbar from '@/components/customer/Navbar'
import { supabase } from '@/lib/supabase/client'
import { getProductImages } from '@/lib/supabase/products'
import { addToCart, addToWishlist, removeFromWishlist, checkInWishlist } from '@/lib/supabase/cart'
import { getCurrentCustomer } from '@/lib/supabase/auth'
import { getProductReviews, Review } from '@/lib/supabase/reviews'

export default function ProductDetailPage() {
  const params = useParams()
  const productId = params.id as string
  
  const [product, setProduct] = useState<any>(null)
  const [images, setImages] = useState<any[]>([])
  const [sellerName, setSellerName] = useState('')
  const [loading, setLoading] = useState(true)
  const [selectedImage, setSelectedImage] = useState(0)
  const [quantity, setQuantity] = useState(1)
  const [selectedColor, setSelectedColor] = useState('')
  const [selectedSize, setSelectedSize] = useState('')
  const [customer, setCustomer] = useState<any>(null)
  const [inWishlist, setInWishlist] = useState(false)
  const [cartLoading, setCartLoading] = useState(false)
  const [allImages, setAllImages] = useState<any[]>([])

  // Reviews State
  const [reviews, setReviews] = useState<Review[]>([])

  useEffect(() => {
    async function fetchProduct() {
      try {
        // Fetch product details
        const { data: productData, error: productError } = await supabase
          .from('products')
          .select('*')
          .eq('id', productId)
          .single()

        if (productData) {
          setProduct(productData)

          // Fetch seller information from seller_profiles
          const { data: sellerData } = await supabase
            .from('seller_profiles')
            .select('business_name')
            .eq('user_id', productData.seller_id)
            .single()

          if (sellerData?.business_name) {
            setSellerName(sellerData.business_name)
          }
        }

        // Fetch product images
        const result = await getProductImages(productId)
        
        if (result.success) {
          const fetchedImages = result.images || []
          
          // Build combined array with all images
          const allProductImages = [...fetchedImages]
          
          // Add primary image if not already in the list
          if (productData?.image_url && !fetchedImages.some(img => img.image_url === productData.image_url)) {
            allProductImages.push({
              image_url: productData.image_url,
              is_primary: true,
              product_id: productId,
              id: 'primary'
            })
          }
          
          // Use fetched images, or fall back to primary image only
          const finalImages = allProductImages.length > 0 ? allProductImages : (
            productData?.image_url 
              ? [{ image_url: productData.image_url, is_primary: true, product_id: productId, id: 'primary' }]
              : []
          )
          
          setImages(fetchedImages)
          setAllImages(finalImages)
          setSelectedImage(0)
        } else if (productData?.image_url) {
          // Fallback: If fetch failed but product has primary image
          const primaryOnly = [{
            image_url: productData.image_url,
            is_primary: true,
            product_id: productId,
            id: 'primary'
          }]
          setAllImages(primaryOnly)
          setSelectedImage(0)
        }
      } catch (err) {
        console.error('Error fetching product:', err)
      } finally {
        setLoading(false)
      }
    }

    if (productId) {
      fetchProduct()
    }
  }, [productId])

  // Fetch customer and check wishlist
  useEffect(() => {
    async function checkCustomer() {
      const result = await getCurrentCustomer()
      if (result.success && result.profile) {
        setCustomer(result.profile)
        
        // Check if product is in wishlist
        const wishlistCheck = await checkInWishlist(result.profile.id, productId)
        if (wishlistCheck.success) {
          setInWishlist(wishlistCheck.inWishlist)
        }
      }
    }
    
    if (productId) {
      checkCustomer()
    }
  }, [productId])

  // Fetch reviews
  useEffect(() => {
    async function fetchReviews() {
      const reviewsResult = await getProductReviews(productId)
      if (reviewsResult.success) {
        setReviews(reviewsResult.reviews)
      }
    }

    if (productId) {
      fetchReviews()
    }
  }, [productId])

  const averageRating = reviews.length > 0 
    ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
    : '0.0'

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <p className="text-slate-500 font-medium">Loading product...</p>
        </div>
      </div>
    )
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-white flex flex-col">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center">
          <p className="text-slate-500 font-medium mb-4">Product not found</p>
          <Link href="/product" className="px-6 py-2 bg-[blue-600] text-white rounded-lg font-bold hover:bg-[blue-700]">
            Back to Products
          </Link>
        </div>
      </div>
    )
  }

  const colors = ['White', 'Pink', 'Gray']
  const sizes = ['XS', 'S', 'M', 'L', 'XL', 'XXL']

  const handleAddToCart = async () => {
    if (!customer) {
      alert('Please login first')
      return
    }
    
    if (product.stock === 0) {
      alert('Product is out of stock')
      return
    }

    setCartLoading(true)
    const result = await addToCart(customer.id, productId, quantity)
    setCartLoading(false)

    if (result.success) {
      alert('Product added to cart!')
    } else {
      alert('Error: ' + result.message)
    }
  }

  const handleWishlist = async () => {
    if (!customer) {
      alert('Please login first')
      return
    }

    setCartLoading(true)
    
    if (inWishlist) {
      // Remove from wishlist
      const { data: wishlistItem } = await supabase
        .from('wishlist')
        .select('id')
        .eq('user_id', customer.id)
        .eq('product_id', productId)
        .single()

      if (wishlistItem) {
        await removeFromWishlist(customer.id, wishlistItem.id)
      }
      setInWishlist(false)
    } else {
      // Add to wishlist
      const result = await addToWishlist(customer.id, productId)
      if (result.success) {
        setInWishlist(true)
      }
    }
    
    setCartLoading(false)
  }

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans flex flex-col">
      <Navbar />

      <main className="flex-1 px-6 lg:px-12 py-8">
        <div className="max-w-7xl mx-auto">
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-sm text-slate-600 mb-8">
            <Link href="/" className="hover:text-blue-600">Home</Link>
            <span>/</span>
            <Link href="/product" className="hover:text-blue-600">Products</Link>
            <span>/</span>
            <span className="text-blue-600 font-bold">{product.name}</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            {/* Left - Product Images Gallery */}
            <div className="flex gap-6">
              {/* Thumbnail Gallery - Left Side (Vertical) */}
              {allImages.length > 1 && (
                <div className="flex flex-col gap-3">
                  {allImages.map((img, idx) => (
                    <button
                      key={idx}
                      onClick={() => setSelectedImage(idx)}
                      className={`h-24 w-24 rounded-lg overflow-hidden flex-shrink-0 border-3 transition-all ${
                        selectedImage === idx
                          ? 'border-blue-600 scale-105 shadow-lg'
                          : 'border-slate-200 hover:border-slate-400 hover:scale-105'
                      }`}
                      title={`Image ${idx + 1}`}
                    >
                      <img
                        src={img.image_url}
                        alt={`Product ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}

              {/* Main Image - Right Side */}
              <div className="flex-1">
                <div className="relative aspect-square bg-slate-100 rounded-2xl overflow-hidden flex items-center justify-center border-4 border-blue-50 group">
                  <img
                    src={allImages[selectedImage]?.image_url || product?.image_url || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&q=80&w=600'}
                    alt={product?.name}
                    className="w-full h-full object-cover"
                  />
                  
                  {/* Navigation Arrows */}
                  {allImages.length > 1 && (
                    <>
                      <button
                        onClick={() => setSelectedImage(selectedImage === 0 ? allImages.length - 1 : selectedImage - 1)}
                        className="absolute left-3 top-1/2 -translate-y-1/2 bg-white/80 backdrop-blur-md hover:bg-white text-slate-900 p-2.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
                        </svg>
                      </button>
                      <button
                        onClick={() => setSelectedImage(selectedImage === allImages.length - 1 ? 0 : selectedImage + 1)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 bg-white/80 backdrop-blur-md hover:bg-white text-slate-900 p-2.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                        </svg>
                      </button>
                      
                      {/* Image Counter */}
                      <div className="absolute bottom-4 right-4 bg-black/70 text-white text-xs font-bold px-3 py-1.5 rounded-full">
                        {selectedImage + 1} / {allImages.length}
                      </div>
                    </>
                  )}

                  {/* Primary Badge */}
                  {allImages[selectedImage]?.is_primary && (
                    <div className="absolute top-4 left-4 bg-blue-600 text-white text-xs font-bold px-3 py-1.5 rounded-full">
                      Primary
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right - Product Details */}
            <div className="space-y-6">
              {/* Title and Rating */}
              <div>
                <h1 className="text-4xl font-black text-slate-900 mb-2">{product.name}</h1>
                <div className="flex items-center gap-2 mt-2">
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map(i => (
                      <span key={i} className={`text-lg ${i <= Math.round(Number(averageRating)) ? 'text-amber-400' : 'text-slate-200'}`}>★</span>
                    ))}
                  </div>
                  <span className="text-sm font-bold text-slate-700">{averageRating}</span>
                  <span className="text-sm text-slate-400">•</span>
                  <span className="text-sm text-slate-500 font-medium">({reviews.length} {reviews.length === 1 ? 'review' : 'reviews'})</span>
                </div>
              </div>

              {/* Seller Info */}
              {sellerName && (
                <div className="flex items-center gap-3 p-4 bg-blue-50 border border-blue-100 rounded-lg">
                  <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-blue-700 rounded-full flex items-center justify-center text-white font-bold">
                    {sellerName.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <p className="text-xs text-slate-500 font-bold">Sold by</p>
                    <p className="text-sm font-black text-slate-900">{sellerName}</p>
                  </div>
                  <button className="text-[blue-600] font-bold text-sm hover:underline">Visit Store</button>
                </div>
              )}

              {/* Price */}
              <div className="space-y-1">
                <div className="flex items-center gap-3">
                  <span className="text-3xl font-black text-blue-600">₹{product.price}</span>
                  <span className="text-xl text-slate-400 line-through">₹{(product.price * 1.2).toFixed(2)}</span>
                  <span className="px-3 py-1 bg-red-500 text-white text-sm font-bold rounded-full">20% OFF</span>
                </div>
                <p className="text-sm text-slate-500">Inclusive of all taxes</p>
              </div>

              {/* Description */}
              <div>
                <p className="text-slate-700 leading-relaxed">{product.description}</p>
              </div>

              {/* Color Selection */}
              <div>
                <label className="block font-bold text-slate-900 mb-3">Color</label>
                <div className="flex gap-3">
                  {colors.map(color => (
                    <button
                      key={color}
                      onClick={() => setSelectedColor(color)}
                      className={`w-12 h-12 rounded-full border-2 font-bold text-xs transition-all ${
                        selectedColor === color
                          ? 'border-blue-600 scale-110'
                          : 'border-slate-300 hover:border-slate-400'
                      }`}
                      style={{
                        backgroundColor: color === 'White' ? '#fff' : color === 'Pink' ? '#fda4af' : '#d1d5db'
                      }}
                      title={color}
                    />
                  ))}
                </div>
              </div>

              {/* Size Selection */}
              <div>
                <label className="block font-bold text-slate-900 mb-3">
                  Size <span className="text-slate-500 font-normal">Size chart</span>
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {sizes.map(size => (
                    <button
                      key={size}
                      onClick={() => setSelectedSize(size)}
                      className={`py-2 px-4 rounded-lg font-bold border-2 transition-all ${
                        selectedSize === size
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-slate-900 border-slate-300 hover:border-blue-600'
                      }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>

              {/* Quantity and Add to Cart */}
              <div className="flex gap-4 items-center pt-4">
                <div className="flex items-center border border-slate-300 rounded-lg">
                  <button
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="px-4 py-2 hover:bg-slate-100 transition-all"
                  >
                    −
                  </button>
                  <span className="px-6 py-2 font-bold">{quantity}</span>
                  <button
                    onClick={() => setQuantity(quantity + 1)}
                    className="px-4 py-2 hover:bg-slate-100 transition-all"
                  >
                    +
                  </button>
                </div>
                <button
                  onClick={handleAddToCart}
                  disabled={product.stock === 0 || cartLoading}
                  className={`flex-1 py-3 rounded-lg font-bold text-white transition-all ${
                    product.stock === 0 || cartLoading
                      ? 'bg-slate-400 cursor-not-allowed'
                      : 'bg-blue-600 hover:bg-blue-700 active:scale-95'
                  }`}
                >
                  {cartLoading ? 'Adding...' : product.stock === 0 ? 'Out of Stock' : 'Add to cart'}
                </button>
                <button 
                  onClick={handleWishlist}
                  disabled={cartLoading}
                  className={`px-6 py-3 border-2 rounded-lg font-bold transition-all ${
                    inWishlist
                      ? 'border-rose-500 text-rose-500 bg-rose-50'
                      : 'border-slate-300 hover:border-blue-600'
                  }`}
                >
                  {inWishlist ? '♥' : '♡'}
                </button>
              </div>

              {/* Delivery Info */}
              <div className="bg-blue-50 border border-blue-100 rounded-xl p-6 space-y-4">
                <h3 className="font-black text-slate-900">Delivery</h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-slate-600">Free standard shipping</span>
                    <span className="font-bold">Free</span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-slate-600">Express delivery</span>
                    <span className="font-bold">₹100.0</span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-slate-600">Pick-up in store</span>
                    <span className="font-bold">Free</span>
                  </div>
                </div>
              </div>

              {/* Return Policy */}
              <div className="bg-blue-50 border border-blue-100 rounded-xl p-6 space-y-3">
                <h3 className="font-black text-slate-900">Return</h3>
                <p className="text-sm text-slate-600">You have 30 days to return the item</p>
                <ul className="text-sm text-slate-600 space-y-2 list-disc list-inside">
                  <li>Free return</li>
                  <li>Free return via USPS DropOff</li>
                </ul>
              </div>

              {/* Stock Info */}
              <div className="text-sm text-slate-600">
                <span className="font-bold">{product.stock}</span> items available
              </div>
            </div>
          </div>

          {/* Reviews Section */}
          <div className="mt-20 pt-12 border-t border-slate-200">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 mb-10">
              <div>
                <h2 className="text-3xl font-black text-slate-900 tracking-tight">Customer Reviews</h2>
                <p className="text-sm text-slate-500 mt-1">Verified ratings and comments from customers</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 items-start">
              {/* Ratings Summary Card */}
              <div className="bg-slate-50/50 border border-slate-100 rounded-3xl p-6 md:p-8 space-y-6">
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Overall Rating</p>
                  <div className="flex items-baseline gap-2">
                    <span className="text-5xl font-black text-slate-900 tracking-tight">{averageRating}</span>
                    <span className="text-xl text-slate-400 font-semibold">/ 5.0</span>
                  </div>
                  
                  <div className="flex items-center gap-2 mt-2">
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map(i => (
                        <span key={i} className={`text-base ${i <= Math.round(Number(averageRating)) ? 'text-amber-400' : 'text-slate-200'}`}>★</span>
                      ))}
                    </div>
                    <span className="text-xs font-bold text-slate-500">Based on {reviews.length} {reviews.length === 1 ? 'rating' : 'ratings'}</span>
                  </div>
                </div>

                {/* Star Bar breakdown */}
                <div className="space-y-3 pt-4 border-t border-slate-100">
                  {[5, 4, 3, 2, 1].map(stars => {
                    const count = reviews.filter(r => r.rating === stars).length
                    const percentage = reviews.length > 0 ? (count / reviews.length) * 100 : 0
                    return (
                      <div key={stars} className="flex items-center gap-3 text-xs">
                        <span className="w-8 font-bold text-slate-600">{stars} ★</span>
                        <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-amber-400 rounded-full transition-all duration-500" 
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                        <span className="w-8 text-right font-semibold text-slate-400">{count}</span>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Reviews List */}
              <div className="lg:col-span-2 space-y-6">
                {reviews.length === 0 ? (
                  <div className="text-center py-16 border-2 border-dashed border-slate-100 rounded-3xl p-8 bg-slate-50/50">
                    <span className="text-4xl block mb-4">💬</span>
                    <h4 className="font-bold text-slate-800 text-base">No Reviews Yet</h4>
                    <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto">
                      There are no reviews for this product yet. Verified buyers can submit feedback directly from their Order History screen.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {reviews.map((review) => (
                      <div key={review.id} className="bg-white border border-slate-100 p-6 rounded-3xl shadow-sm space-y-3">
                        <div className="flex items-center justify-between gap-4">
                          {/* Reviewer Details */}
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center text-xs font-bold text-slate-700 overflow-hidden flex-shrink-0">
                              {review.profiles?.avatar_url ? (
                                <img src={review.profiles.avatar_url} alt="" className="w-full h-full object-cover" />
                              ) : (
                                review.profiles?.full_name?.split(' ').map((n: string) => n[0]).join('').toUpperCase() || 'CU'
                              )}
                            </div>
                            <div>
                              <p className="text-sm font-bold text-slate-800">{review.profiles?.full_name || 'Verified Customer'}</p>
                              <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-wide flex items-center gap-1 mt-0.5">
                                🛡️ Verified Purchaser
                              </p>
                            </div>
                          </div>

                          {/* Date and Rating */}
                          <div className="text-right">
                            <div className="flex items-center justify-end gap-0.5">
                              {[1, 2, 3, 4, 5].map(i => (
                                <span key={i} className={`text-xs ${i <= review.rating ? 'text-amber-400' : 'text-slate-200'}`}>★</span>
                              ))}
                            </div>
                            <span className="text-[10px] text-slate-400 font-semibold block mt-1">
                              {new Date(review.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                            </span>
                          </div>
                        </div>

                        {/* Comment text */}
                        <p className="text-sm text-slate-600 leading-relaxed font-medium pl-1">
                          {review.comment}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Related Products */}
          <div className="mt-20 pt-12 border-t border-slate-200">
            <h2 className="text-2xl font-black text-slate-900 mb-8">You might also like</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {/* Placeholder for related products */}
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="group">
                  <div className="aspect-square bg-slate-100 rounded-2xl overflow-hidden mb-4 animate-pulse"></div>
                  <div className="space-y-2">
                    <div className="h-4 bg-slate-200 rounded w-3/4 animate-pulse"></div>
                    <div className="h-4 bg-slate-200 rounded w-1/2 animate-pulse"></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
