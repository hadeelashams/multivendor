'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Navbar from '@/components/customer/Navbar'
import { supabase } from '@/lib/supabase/client'
import { getCurrentCustomer } from '@/lib/supabase/auth'
import { addToCart, addToWishlist, removeFromWishlist } from '@/lib/supabase/cart'

export default function Home() {
  const [products, setProducts] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [customer, setCustomer] = useState<any>(null)
  const [wishlistItems, setWishlistItems] = useState<string[]>([])
  const [selectedCategory, setSelectedCategory] = useState<string>('all')

  useEffect(() => {
    async function fetchProducts() {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .order('created_at', { ascending: false })
      
      if (data) setProducts(data)
      setLoading(false)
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
    e.stopPropagation()
    if (!customer) {
      alert('Please login first')
      return
    }
    
    const result = await addToCart(customer.id, productId, 1)
    if (result.success) {
      alert('Product added to cart!')
    } else {
      alert('Error: ' + result.message)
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

  const categories = [
    { id: 'all', name: 'All Products', icon: '🛍️', image: 'https://cdn.sell2.brightspotcdn.com/dims4/default/7211555/2147483647/strip/true/crop/1464x725+0+0/resize/1464x725!/quality/90/?url=https%3A%2F%2Fsell2-production-sell2.s3.us-west-2.amazonaws.com%2Fbrightspot%2Fb5%2F94%2F3316a67d4d8a95afbcafdba86f81%2Fhigh-demand-products-collage.jpg' },
    { id: 'tshirt', name: 'T-Shirt', icon: '👕', image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=200&h=200&auto=format&fit=crop' },
    { id: 'jacket', name: 'Jacket', icon: '🧥', image: 'https://assets.myntassets.com/assets/images/2025/APRIL/24/tjlztGaF_822d160dea33450c94a27cc17dfdaf4c.jpg' },
    { id: 'jeans', name: 'Jeans', icon: '👖', image: 'https://m.media-amazon.com/images/I/71BdAiPM0iL._AC_UY1100_.jpg' },
    { id: 'Bag', name: 'Bag', icon: '👜', image: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=200&h=200&auto=format&fit=crop' },
    { id: 'Footwear', name: 'Footwear', icon: '👠', image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=200&h=200&auto=format&fit=crop' },
    { id: 'Watch', name: 'Watches', icon: '⌚', image: 'https://res.cloudinary.com/wc-photo/image/upload/c_limit,w_2048,g_center/f_auto/q_auto/v1718608940/cms/Top-Luxury-Watch-Brands-banner-_8236e3cae6?_a=BAVAfVDW0' },
    { id: 'Jewels', name: 'Jewelry', icon: '💍', image: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=200&h=200&auto=format&fit=crop' },
  ]

  const filteredProducts = products.filter(product => {
    if (!selectedCategory || selectedCategory === 'all') return true
    const productSub = product.subcategory?.toLowerCase() || ''
    const productCat = product.category?.toLowerCase() || ''
    const filterVal = selectedCategory.toLowerCase()
    return productSub === filterVal || productCat === filterVal
  })

  const brands = [
    { name: 'Staples', color: 'bg-rose-500' },
    { name: 'Target', color: 'bg-red-600' },
    { name: 'Sports', color: 'bg-emerald-500' },
    { name: 'Grocery', color: 'bg-rose-600' },
    { name: 'Container', color: 'bg-blue-600' },
    { name: 'Moffat', color: 'bg-black' },
    { name: 'Hills', color: 'bg-green-700' },
    { name: 'Bevmo', color: 'bg-red-700' },
  ]

  return (
    <div className="min-h-screen bg-slate-900 text-white font-sans flex flex-col">
      <Navbar />

      <main className="flex-1">
        {/* Hero Section */}
        {selectedCategory === 'all' && (
          <section className="relative px-6 lg:px-12 py-4 lg:py-8 overflow-hidden">
            <div className="max-w-7xl mx-auto flex flex-col lg:flex-row items-center justify-between gap-12">
              {/* Left Content */}
              <div className="lg:w-1/2 z-10 text-white">
                <p className="text-blue-300 font-bold text-sm uppercase tracking-widest mb-4 opacity-80">Featured Collection</p>
                <h1 className="text-5xl lg:text-7xl font-black text-white mb-6 leading-tight">
                  Jackets for the<br />Modern Man
                </h1>
                <p className="text-slate-300 text-lg font-medium mb-10 max-w-md">
                  Discover the perfect blend of style and comfort with our exclusive collection of modern jackets.
                </p>
                <button className="px-8 py-4 bg-white text-slate-900 font-bold rounded-lg hover:bg-slate-100 transition-all active:scale-95 inline-block">
                  Discovery Now
                </button>
              </div>

              {/* Right Content - Background Image */}
              <div className="lg:w-1/2 h-56 lg:h-96 absolute right-0 top-0 lg:relative lg:top-auto lg:right-auto opacity-30 lg:opacity-100">
                <img 
                  src="https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=800&auto=format&fit=crop&q=80" 
                  alt="Modern Jacket" 
                  className="w-full h-full object-cover rounded-lg"
                />
              </div>
            </div>

            {/* Gradient Background */}
            <div className="absolute inset-0 bg-gradient-to-r from-slate-900 via-blue-900 to-slate-900 -z-10"></div>
          </section>
        )}

        {/* Top Categories */}
        <section className="px-6 lg:px-12 py-12 bg-white">
          <div className="max-w-7xl mx-auto">
            <h2 className="text-2xl font-black text-slate-900 mb-8">Shop Our Top Categories</h2>
            <div className="flex overflow-x-auto gap-8 pb-4">
              {categories.map((cat, i) => {
                const isActive = selectedCategory === cat.id
                return (
                  <div 
                    key={i} 
                    onClick={() => setSelectedCategory(cat.id)}
                    className="flex flex-col items-center cursor-pointer group flex-shrink-0"
                  >
                    <div className={`w-24 h-24 rounded-lg flex items-center justify-center overflow-hidden transition-all shadow-md ${
                      isActive 
                        ? 'ring-4 ring-blue-600 ring-offset-4 scale-110 shadow-lg shadow-blue-600/30' 
                        : 'bg-blue-100 group-hover:bg-blue-200 group-hover:scale-105'
                    }`}>
                      <img src={cat.image} alt={cat.name} className="w-full h-full object-cover" />
                    </div>
                    <span className={`font-bold mt-3 text-sm whitespace-nowrap transition-colors ${
                      isActive ? 'text-blue-600 font-extrabold' : 'text-slate-800 group-hover:text-blue-600'
                    }`}>
                      {cat.name}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {selectedCategory === 'all' ? (
          <>
            {/* Best Offers Section */}
            <section className="px-6 lg:px-12 py-12 bg-white">
              <div className="max-w-7xl mx-auto">
                <h2 className="text-2xl font-black text-slate-900 mb-8">The Best Offers of the Day For You!</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
                  {products.slice(0, 4).map((product) => (
                    <Link key={product.id} href={`/product/${product.id}`} className="group block">
                      <div className="aspect-square bg-slate-100 rounded-lg overflow-hidden mb-4 relative shadow-md hover:shadow-lg transition-shadow">
                        <img src={product.image_url} alt={product.name} className="w-full h-full object-cover transition-transform group-hover:scale-110" />
                        <button 
                          onClick={(e) => handleWishlist(product.id, e)}
                          className={`absolute top-4 right-4 w-8 h-8 bg-white rounded-full flex items-center justify-center font-bold text-lg shadow-md ${
                            wishlistItems.includes(product.id) ? 'text-blue-600' : 'text-slate-400 hover:text-blue-600'
                          } transition-colors`}
                        >
                          {wishlistItems.includes(product.id) ? '♥' : '♡'}
                        </button>
                      </div>
                      <div className="flex justify-between items-start gap-4">
                        <div>
                          <h3 className="font-bold text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-1">{product.name}</h3>
                          <p className="text-xs text-slate-500 line-clamp-1 mt-1">{product.description?.slice(0, 30)}...</p>
                          <div className="flex items-center gap-1 mt-2">
                            {[1, 2, 3, 4, 5].map(s => <span key={s} className="text-yellow-400 text-xs">★</span>)}
                            <span className="text-[10px] text-slate-400 font-bold ml-1">(121)</span>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="font-black text-slate-900 text-lg">₹{product.price}</span>
                          <button 
                            onClick={(e) => handleAddToCart(product.id, e)}
                            disabled={product.stock === 0}
                            className={`block mt-2 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-tighter transition-all ${
                              product.stock === 0 
                                ? 'bg-slate-200 text-slate-400 cursor-not-allowed' 
                                : 'bg-blue-600 text-white hover:bg-blue-700'
                            }`}
                          >
                            Add to Cart
                          </button>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </section>

            {/* Brand Section */}
            <section className="px-6 lg:px-12 py-12 bg-slate-50">
              <div className="max-w-7xl mx-auto">
                <h2 className="text-2xl font-black text-slate-900 mb-8">Choose By Brand</h2>
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-4 gap-4">
                  {brands.map((brand, i) => (
                    <div key={i} className="bg-white p-6 rounded-lg flex items-center gap-4 border border-slate-200 cursor-pointer hover:shadow-md transition-all hover:border-blue-300">
                      <div className={`${brand.color} w-12 h-12 rounded-lg flex items-center justify-center text-white font-black text-sm`}>{brand.name[0]}</div>
                      <div>
                        <h3 className="font-bold text-sm text-slate-900">{brand.name}</h3>
                        <p className="text-[10px] text-slate-500">24h Delivery</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Weekly Best Selling */}
            <section className="px-6 lg:px-12 py-12 bg-white">
              <div className="max-w-7xl mx-auto">
                <h2 className="text-2xl font-black text-slate-900 mb-8">Weekly Best-Selling Items</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
                  {products.slice(4, 8).map((product) => (
                    <div key={product.id} className="group">
                      <div className="aspect-square bg-slate-100 rounded-lg overflow-hidden mb-4 relative shadow-md hover:shadow-lg transition-shadow">
                        <img src={product.image_url} alt={product.name} className="w-full h-full object-cover transition-transform group-hover:scale-110" />
                        <button className="absolute top-4 right-4 w-8 h-8 bg-white rounded-full flex items-center justify-center text-slate-400 shadow-md hover:text-blue-600 transition-colors">♡</button>
                      </div>
                      <div className="flex justify-between items-start">
                        <div>
                          <h3 className="font-bold text-slate-900 line-clamp-1">{product.name}</h3>
                          <p className="text-xs text-slate-500">{product.category}</p>
                        </div>
                        <div className="text-right">
                          <span className="font-black text-slate-900">₹{product.price}</span>
                          <button 
                            onClick={(e) => handleAddToCart(product.id, e)}
                            disabled={product.stock === 0}
                            className={`block mt-2 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-tighter transition-all ${
                              product.stock === 0 
                                ? 'bg-slate-200 text-slate-400 cursor-not-allowed' 
                                : 'bg-blue-600 text-white hover:bg-blue-700'
                            }`}
                          >
                            Add to Cart
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Promo Banner */}
            <section className="px-6 lg:px-12 py-12 bg-slate-50">
              <div className="max-w-7xl mx-auto bg-gradient-to-r from-blue-600 to-blue-700 rounded-2xl overflow-hidden flex flex-col md:flex-row items-center relative">
                <div className="p-12 lg:p-20 md:w-3/5 z-10">
                  <h2 className="text-4xl lg:text-5xl font-black text-white mb-6">
                    Get ₹500 back with 10% cash back.
                  </h2>
                  <p className="text-blue-100 font-medium mb-10 max-w-md">
                    Enjoy up to 50% off on selected items. Limited time offer!
                  </p>
                  <button className="px-10 py-4 bg-white text-blue-600 font-bold rounded-lg hover:bg-slate-100 transition-all">
                    Learn More
                  </button>
                </div>
                <div className="md:w-2/5 h-96 md:h-full relative">
                  <img src="https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&q=80&w=800" alt="Promo" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-blue-600/20"></div>
                </div>
              </div>
            </section>

            {/* Greatest Offers Today */}
            <section className="px-6 lg:px-12 py-12 bg-white">
              <div className="max-w-7xl mx-auto">
                <h2 className="text-2xl font-black text-slate-900 mb-8">The Greatest Offers for You Today</h2>
                <div className="flex gap-4 overflow-x-auto pb-8 scrollbar-hide">
                  {['All Offers', 'Gadgets', 'Travel', 'Food', 'Beauty', 'Fashion'].map((filter, i) => (
                    <button key={i} className={`px-6 py-2 rounded-lg whitespace-nowrap font-bold text-sm transition-all ${i === 0 ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
                      {filter}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
                  {products.slice(0, 8).map((product) => (
                    <div key={product.id} className="group">
                      <div className="aspect-square bg-slate-100 rounded-lg overflow-hidden mb-4 relative shadow-md hover:shadow-lg transition-shadow">
                        <img src={product.image_url} alt={product.name} className="w-full h-full object-cover transition-transform group-hover:scale-110" />
                      </div>
                      <div className="flex justify-between items-start">
                        <div>
                          <h3 className="font-bold text-slate-900 line-clamp-1">{product.name}</h3>
                          <p className="text-xs text-slate-500">{product.category}</p>
                        </div>
                        <div className="text-right">
                          <span className="font-black text-slate-900">₹{product.price}</span>
                          <button 
                            onClick={(e) => handleAddToCart(product.id, e)}
                            disabled={product.stock === 0}
                            className={`block mt-2 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-tighter transition-all ${
                              product.stock === 0 
                                ? 'bg-slate-200 text-slate-400 cursor-not-allowed' 
                                : 'bg-blue-600 text-white hover:bg-blue-700'
                            }`}
                          >
                            Add to Cart
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </>
        ) : (
          /* Filtered Products View */
          <section className="px-6 lg:px-12 py-12 bg-white flex-1 min-h-[50vh]">
            <div className="max-w-7xl mx-auto">
              <div className="flex items-center justify-between border-b border-slate-100 pb-6 mb-8 flex-wrap gap-4 font-sans">
                <div>
                  <span className="text-xs font-black uppercase tracking-wider text-blue-600">Category Filter Active</span>
                  <h2 className="text-3xl font-black text-slate-900 mt-1">
                    Showing "{categories.find(c => c.id === selectedCategory)?.name}" Products
                  </h2>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-sm font-bold text-slate-500 bg-slate-100 px-3 py-1.5 rounded-lg font-sans">
                    {filteredProducts.length} {filteredProducts.length === 1 ? 'item' : 'items'} found
                  </span>
                  <button 
                    onClick={() => setSelectedCategory('all')}
                    className="px-4 py-2 border border-slate-200 hover:border-slate-300 text-slate-700 font-bold rounded-lg text-sm transition-all hover:bg-slate-50 active:scale-95 font-sans"
                  >
                    Clear Filter ✕
                  </button>
                </div>
              </div>

              {loading ? (
                <div className="py-20 flex justify-center items-center">
                  <span className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : filteredProducts.length === 0 ? (
                <div className="py-20 text-center bg-slate-50 rounded-2xl border border-slate-100 font-sans">
                  <span className="text-4xl">🛍️</span>
                  <h3 className="text-lg font-bold text-slate-700 mt-4">No products found</h3>
                  <p className="text-sm text-slate-400 mt-1">We couldn't find any products matching this category right now.</p>
                  <button 
                    onClick={() => setSelectedCategory('all')}
                    className="mt-6 px-6 py-2.5 bg-blue-600 text-white font-bold rounded-lg text-sm hover:bg-blue-700 transition-all shadow-md active:scale-95"
                  >
                    View All Products
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
                  {filteredProducts.map((product) => (
                    <Link key={product.id} href={`/product/${product.id}`} className="group block">
                      <div className="aspect-square bg-slate-100 rounded-lg overflow-hidden mb-4 relative shadow-md hover:shadow-lg transition-shadow">
                        <img src={product.image_url} alt={product.name} className="w-full h-full object-cover transition-transform group-hover:scale-110" />
                        <button 
                          onClick={(e) => handleWishlist(product.id, e)}
                          className={`absolute top-4 right-4 w-8 h-8 bg-white rounded-full flex items-center justify-center font-bold text-lg shadow-md ${
                            wishlistItems.includes(product.id) ? 'text-blue-600' : 'text-slate-400 hover:text-blue-600'
                          } transition-colors`}
                        >
                          {wishlistItems.includes(product.id) ? '♥' : '♡'}
                        </button>
                      </div>
                      <div className="flex justify-between items-start gap-4">
                        <div>
                          <h3 className="font-bold text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-1">{product.name}</h3>
                          <p className="text-xs text-slate-500 line-clamp-1 mt-1">{product.description?.slice(0, 30)}...</p>
                          <div className="flex items-center gap-1 mt-2">
                            {[1, 2, 3, 4, 5].map(s => <span key={s} className="text-yellow-400 text-xs">★</span>)}
                            <span className="text-[10px] text-slate-400 font-bold ml-1">(121)</span>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="font-black text-slate-900 text-lg">₹{product.price}</span>
                          <button 
                            onClick={(e) => handleAddToCart(product.id, e)}
                            disabled={product.stock === 0}
                            className={`block mt-2 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-tighter transition-all ${
                              product.stock === 0 
                                ? 'bg-slate-200 text-slate-400 cursor-not-allowed' 
                                : 'bg-blue-600 text-white hover:bg-blue-700'
                            }`}
                          >
                            Add to Cart
                          </button>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-slate-900 text-white px-6 lg:px-12 py-20 border-t border-slate-800 mt-20">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="text-blue-400 flex items-center gap-2 hover:text-blue-300 transition-colors">
            <svg className="w-8 h-8" viewBox="0 0 24 24" fill="currentColor">
              <path d="M7 18c-1.1 0-1.99.9-1.99 2S5.9 22 7 22s2-.9 2-2-.9-2-2-2zM1 2v2h2l3.6 7.59-1.35 2.45c-.16.28-.25.61-.25.96 0 1.1.9 2 2 2h12v-2H7.42c-.14 0-.25-.11-.25-.25l.03-.12.9-1.63h7.45c.75 0 1.41-.41 1.75-1.03l3.58-6.49c.08-.14.12-.31.12-.48 0-.55-.45-1-1-1H5.21l-.94-2H1zm16 16c-1.1 0-1.99.9-1.99 2s.89 2 1.99 2 2-.9 2-2-.9-2-2-2z" />
            </svg>
            <span className="font-black text-2xl tracking-tighter">Mixtas</span>
          </div>
          <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">© 2026 Mixtas. All rights reserved.</p>
          <div className="flex gap-8">
            <Link href="#" className="text-slate-400 text-xs font-bold hover:text-blue-400 transition-colors">Terms</Link>
            <Link href="#" className="text-slate-400 text-xs font-bold hover:text-blue-400 transition-colors">Privacy</Link>
            <Link href="#" className="text-slate-400 text-xs font-bold hover:text-blue-400 transition-colors">Cookies</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}

