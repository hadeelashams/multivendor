'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import Navbar from '@/components/customer/Navbar'
import { supabase } from '@/lib/supabase/client'
import { getProductImages } from '@/lib/supabase/products'
import { addToCart, addToWishlist, removeFromWishlist, checkInWishlist } from '@/lib/supabase/cart'
import { getCurrentCustomer } from '@/lib/supabase/auth'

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
        if (result.success && result.images) {
          setImages(result.images)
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
          <Link href="/product" className="px-6 py-2 bg-[#1a6b5e] text-white rounded-lg font-bold hover:bg-[#0f4c42]">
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
            <Link href="/" className="hover:text-[#1a6b5e]">Home</Link>
            <span>/</span>
            <Link href="/product" className="hover:text-[#1a6b5e]">Products</Link>
            <span>/</span>
            <span className="text-[#1a6b5e] font-bold">{product.name}</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            {/* Left - Product Images */}
            <div className="flex gap-6">
              {/* Thumbnails - Left Side */}
              {images.length > 0 && (
                <div className="flex flex-col gap-3 h-fit">
                  {images.map((img, idx) => (
                    <button
                      key={idx}
                      onClick={() => setSelectedImage(idx)}
                      className={`w-24 h-24 rounded-xl overflow-hidden flex-shrink-0 border-2 transition-all ${
                        selectedImage === idx
                          ? 'border-[#1a6b5e] scale-105'
                          : 'border-slate-200 hover:border-slate-300 hover:scale-105'
                      }`}
                    >
                      <img
                        src={img.image_url}
                        alt={`Product ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                  {product.image_url && !images.find(img => img.image_url === product.image_url) && (
                    <button
                      onClick={() => setSelectedImage(images.length)}
                      className={`w-24 h-24 rounded-xl overflow-hidden flex-shrink-0 border-2 transition-all ${
                        selectedImage === images.length
                          ? 'border-[#1a6b5e] scale-105'
                          : 'border-slate-200 hover:border-slate-300 hover:scale-105'
                      }`}
                    >
                      <img
                        src={product.image_url}
                        alt="Product"
                        className="w-full h-full object-cover"
                      />
                    </button>
                  )}
                </div>
              )}

              {/* Main Image - Right Side */}
              <div className="flex-1">
                <div className="aspect-square bg-slate-100 rounded-2xl overflow-hidden flex items-center justify-center border-4 border-[#d4f1ed]">
                  <img
                    src={images[selectedImage]?.image_url || product.image_url || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&q=80&w=600'}
                    alt={product.name}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>

            {/* Right - Product Details */}
            <div className="space-y-6">
              {/* Title and Rating */}
              <div>
                <h1 className="text-4xl font-black text-slate-900 mb-2">{product.name}</h1>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map(i => (
                    <span key={i} className="text-amber-400 text-lg">★</span>
                  ))}
                  <span className="text-sm text-slate-500 font-bold">(128 reviews)</span>
                </div>
              </div>

              {/* Seller Info */}
              {sellerName && (
                <div className="flex items-center gap-3 p-4 bg-[#f0fffe] border border-[#d4f1ed] rounded-lg">
                  <div className="w-10 h-10 bg-gradient-to-br from-[#1a6b5e] to-[#0f4c42] rounded-full flex items-center justify-center text-white font-bold">
                    {sellerName.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <p className="text-xs text-slate-500 font-bold">Sold by</p>
                    <p className="text-sm font-black text-slate-900">{sellerName}</p>
                  </div>
                  <button className="text-[#1a6b5e] font-bold text-sm hover:underline">Visit Store</button>
                </div>
              )}

              {/* Price */}
              <div className="space-y-1">
                <div className="flex items-center gap-3">
                  <span className="text-3xl font-black text-[#1a6b5e]">₹{product.price}</span>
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
                          ? 'border-[#1a6b5e] scale-110'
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
                          ? 'bg-[#1a6b5e] text-white border-[#1a6b5e]'
                          : 'bg-white text-slate-900 border-slate-300 hover:border-[#1a6b5e]'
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
                      : 'bg-[#1a6b5e] hover:bg-[#0f4c42] active:scale-95'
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
                      : 'border-slate-300 hover:border-[#1a6b5e]'
                  }`}
                >
                  {inWishlist ? '♥' : '♡'}
                </button>
              </div>

              {/* Delivery Info */}
              <div className="bg-[#f0fffe] border border-[#d4f1ed] rounded-xl p-6 space-y-4">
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
              <div className="bg-[#f0fffe] border border-[#d4f1ed] rounded-xl p-6 space-y-3">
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
