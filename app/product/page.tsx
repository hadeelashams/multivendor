'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Navbar from '@/components/customer/Navbar'
import { supabase } from '@/lib/supabase/client'
import { getCurrentCustomer } from '@/lib/supabase/auth'
import { addToCart, addToWishlist, removeFromWishlist, checkInWishlist } from '@/lib/supabase/cart'

export default function ProductPage() {
  const [products, setProducts] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [customer, setCustomer] = useState<any>(null)
  const [wishlistItems, setWishlistItems] = useState<string[]>([])

  const categories = ['all', 'Fashion', 'Footwear', 'Bags', 'Accessories', 'Jackets', 'Watches']

  useEffect(() => {
    async function fetchProducts() {
      try {
        const { data, error } = await supabase
          .from('products')
          .select('*')
          .order('created_at', { ascending: false })
        
        if (data) {
          setProducts(data)
        }
      } catch (err) {
        console.error('Error fetching products:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchProducts()
  }, [])

  // Fetch customer and wishlist
  useEffect(() => {
    async function fetchCustomerAndWishlist() {
      const result = await getCurrentCustomer()
      if (result.success && result.profile) {
        setCustomer(result.profile)
        
        // Fetch wishlist items
        const { data } = await supabase
          .from('wishlist')
          .select('product_id')
          .eq('user_id', result.profile.id)
        
        if (data) {
          setWishlistItems(data.map(item => item.product_id))
        }
      }
    }
    
    fetchCustomerAndWishlist()
  }, [])

  const handleAddToCart = async (productId: string, e: React.MouseEvent) => {
    e.preventDefault()
    if (!customer) {
      alert('Please login first')
      return
    }
    
    const result = await addToCart(customer.id, productId, 1)
    if (result.success) {
      alert('Product added to cart!')
    }
  }

  const handleWishlist = async (productId: string, e: React.MouseEvent) => {
    e.preventDefault()
    if (!customer) {
      alert('Please login first')
      return
    }

    if (wishlistItems.includes(productId)) {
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
      setWishlistItems(wishlistItems.filter(id => id !== productId))
    } else {
      // Add to wishlist
      const result = await addToWishlist(customer.id, productId)
      if (result.success) {
        setWishlistItems([...wishlistItems, productId])
      }
    }
  }

  const filteredProducts = products.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         product.description.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCategory = selectedCategory === 'all' || product.category === selectedCategory
    return matchesSearch && matchesCategory
  })

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans flex flex-col">
      <Navbar />

      <main className="flex-1">
        {/* Page Header */}
        <section className="bg-gradient-to-r from-[#d4f1ed] to-[#c8e6e0] px-6 lg:px-12 py-12">
          <div className="max-w-7xl mx-auto">
            <h1 className="text-5xl font-black text-[#0f4c42] mb-4">Our Products</h1>
            <p className="text-[#1a6b5e] font-medium">Discover our amazing collection of fashion, footwear, bags and more</p>
          </div>
        </section>

        {/* Search and Filters */}
        <section className="px-6 lg:px-12 py-8 border-b border-slate-100">
          <div className="max-w-7xl mx-auto">
            {/* Search Box */}
            <div className="mb-8">
              <input
                type="text"
                placeholder="Search products..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-6 py-3 border border-[#b8dfd8] rounded-lg focus:outline-none focus:border-[#1a6b5e] focus:ring-2 focus:ring-[#d4f1ed] transition-all"
              />
            </div>

            {/* Category Filters */}
            <div className="flex flex-wrap gap-3">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-6 py-2 rounded-full font-bold text-sm transition-all ${
                    selectedCategory === cat
                      ? 'bg-[#1a6b5e] text-white'
                      : 'bg-[#d4f1ed] text-[#1a6b5e] hover:bg-[#c8e6e0]'
                  }`}
                >
                  {cat.charAt(0).toUpperCase() + cat.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Products Grid */}
        <section className="px-6 lg:px-12 py-12">
          <div className="max-w-7xl mx-auto">
            {loading ? (
              <div className="text-center py-12">
                <p className="text-slate-500 font-medium">Loading products...</p>
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-slate-500 font-medium mb-4">No products found</p>
                <button
                  onClick={() => {
                    setSearchTerm('')
                    setSelectedCategory('all')
                  }}
                  className="px-6 py-2 bg-[#1a6b5e] text-white rounded-lg font-bold hover:bg-[#0f4c42] transition-all"
                >
                  Clear Filters
                </button>
              </div>
            ) : (
              <div>
                <p className="text-sm font-bold text-slate-500 mb-6">
                  Showing {filteredProducts.length} product{filteredProducts.length !== 1 ? 's' : ''}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
                  {filteredProducts.map((product) => (
                    <Link key={product.id} href={`/product/${product.id}`} className="group block">
                      <div className="aspect-square bg-slate-50 rounded-[2.5rem] overflow-hidden mb-4 relative shadow-sm hover:shadow-lg transition-shadow">
                        <img
                          src={product.image_url || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&q=80&w=400'}
                          alt={product.name}
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                        />
                        {product.stock < 10 && product.stock > 0 && (
                          <div className="absolute top-4 right-4 bg-amber-400 text-white px-3 py-1 rounded-full text-[10px] font-bold">
                            Low Stock
                          </div>
                        )}
                        {product.stock === 0 && (
                          <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                            <span className="text-white font-bold">Out of Stock</span>
                          </div>
                        )}
                      </div>

                      <div className="space-y-2">
                        <h3 className="font-bold text-slate-900 line-clamp-2 group-hover:text-[#1a6b5e] transition-colors">{product.name}</h3>
                        <p className="text-xs text-slate-500">{product.category}</p>
                        <p className="text-sm text-slate-600 line-clamp-2">{product.description}</p>

                        <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                          <div className="flex flex-col">
                            <span className="text-lg font-black text-[#1a6b5e]">₹{product.price.toFixed(2)}</span>
                            <span className="text-[10px] text-slate-400 font-bold">{product.stock} in stock</span>
                          </div>
                          <div className="flex gap-2">
                            <button
                              disabled={product.stock === 0}
                              onClick={(e) => handleAddToCart(product.id, e)}
                              className={`px-4 py-2 rounded-lg font-bold text-sm transition-all ${
                                product.stock === 0
                                  ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                                  : 'bg-[#1a6b5e] text-white hover:bg-[#0f4c42] active:scale-95'
                              }`}
                            >
                              Add to Cart
                            </button>
                            <button
                              onClick={(e) => handleWishlist(product.id, e)}
                              className={`px-3 py-2 rounded-lg font-bold text-sm transition-all ${
                                wishlistItems.includes(product.id)
                                  ? 'text-rose-500'
                                  : 'text-slate-400 hover:text-rose-500'
                              }`}
                            >
                              {wishlistItems.includes(product.id) ? '♥' : '♡'}
                            </button>
                          </div>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  )
}
