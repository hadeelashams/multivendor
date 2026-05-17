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
    { name: 'T-Shirt', icon: '👕', image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=200&h=200&auto=format&fit=crop' },
    { name: 'Jacket', icon: '🧥', image: 'https://assets.myntassets.com/assets/images/2025/APRIL/24/tjlztGaF_822d160dea33450c94a27cc17dfdaf4c.jpg' },
    { name: 'Short', icon: '⚽', image: 'https://cdn-images.farfetch-contents.com/20/19/77/89/20197789_50475685_600.jpg' },
    { name: 'Jeans', icon: '👖', image: 'https://m.media-amazon.com/images/I/71BdAiPM0iL._AC_UY1100_.jpg' },
    { name: 'Bag', icon: '👜', image: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=200&h=200&auto=format&fit=crop' },
    { name: 'Shoes', icon: '👠', image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=200&h=200&auto=format&fit=crop' },
    { name: 'Watches', icon: '⌚', image: 'https://res.cloudinary.com/wc-photo/image/upload/c_limit,w_2048,g_center/f_auto/q_auto/v1718608940/cms/Top-Luxury-Watch-Brands-banner-_8236e3cae6?_a=BAVAfVDW0' },
    { name: 'Cap', icon: '🧢', image: 'https://quapri.in/wp-content/uploads/2024/04/SportsCapRed.webp' },
  ]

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
    <div className="min-h-screen bg-white text-slate-900 font-sans flex flex-col">
      <Navbar />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="px-6 lg:px-12 py-3">
          <div className="max-w-7xl mx-auto bg-gradient-to-r from-[#c8e6e0] to-[#b8dfd8] rounded-[3rem] p-6 lg:p-10 flex flex-col lg:flex-row items-center justify-between relative overflow-hidden">
            {/* Left Content */}
            <div className="max-w-xl z-10">
              <p className="text-[#1a6b5e] font-bold text-sm uppercase tracking-widest mb-4">Trending Fashion</p>
              <h1 className="text-6xl lg:text-7xl font-black text-[#0f4c42] mb-4 leading-tight">
                Style &amp;<br />Elegance
              </h1>
              <p className="text-[#2d8b7f] text-base font-bold uppercase tracking-widest mb-10">
                Fashion forward collection
              </p>
              <button className="px-8 py-4 bg-gradient-to-r from-[#1a6b5e] to-[#0f4c42] text-white font-bold rounded-full hover:shadow-lg transition-all active:scale-95 flex items-center gap-2">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M9 2l-1.5 1.5L17 12 7.5 21.5 9 23l10-10 10-10-10-11z" />
                </svg>
                Shop Now
              </button>
            </div>

            {/* Right Content - Large Circle with Image */}
            <div className="lg:w-1/2 flex justify-center lg:justify-end mt-8 lg:mt-0 z-10 relative pb-12">
              <div className="w-[380px] h-[380px] bg-gradient-to-b from-[#e8f7f5] to-[#d4f1ed] rounded-full flex items-center justify-center shadow-2xl relative border-4 border-[#c8e6e0]">
                <div className="w-[340px] h-[340px] bg-white/40 rounded-full flex items-center justify-center backdrop-blur-sm">
                  <img 
                    src="https://redtape.com/cdn/shop/files/RSL0493A_1_jpg.jpg?v=1756809947" 
                    alt="Fashion Shoes" 
                    className="w-72 h-72 object-cover drop-shadow-2xl rounded-full" 
                  />
                </div>
                
                {/* Decorative floating tags */}
                <div className="absolute top-8 right-8 bg-white shadow-xl px-4 py-2 rounded-full text-xs font-bold text-[#1a6b5e]">
                  Stylish
                </div>
                <div className="absolute bottom-12 left-8 bg-white shadow-xl px-4 py-2 rounded-full text-xs font-bold text-[#1a6b5e]">
                  Trendy!
                </div>
                
                {/* Side product circles */}
                <div className="absolute -right-6 top-14 w-20 h-20 bg-gradient-to-br from-rose-400 to-rose-500 rounded-full shadow-2xl flex items-center justify-center hover:scale-110 transition-transform cursor-pointer border-4 border-white">
                  <span className="text-3xl">👠</span>
                </div>
                <div className="absolute -right-10 bottom-16 w-24 h-24 bg-gradient-to-br from-pink-400 to-pink-500 rounded-full shadow-2xl flex items-center justify-center hover:scale-110 transition-transform cursor-pointer border-4 border-white">
                  <span className="text-4xl">👜</span>
                </div>
                <div className="absolute -right-2 bottom-2 w-20 h-20 bg-gradient-to-br from-purple-400 to-purple-500 rounded-full shadow-2xl flex items-center justify-center hover:scale-110 transition-transform cursor-pointer border-4 border-white">
                  <span className="text-3xl">🕶️</span>
                </div>
              </div>

              {/* Continue Shopping Arrow */}
              <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 text-[#1a6b5e] text-sm font-bold flex items-center gap-2 hover:gap-3 transition-all cursor-pointer">
                Continue shopping <span className="text-xl">→</span>
              </div>
            </div>
          </div>
        </section>


        {/* Top Categories */}
        <section className="px-6 lg:px-12 py-12">
          <div className="max-w-7xl mx-auto">
            <h2 className="text-xl font-black text-slate-900 mb-8">Shop Our Top Categories</h2>
            <div className="flex overflow-x-auto gap-8 pb-4">
              {categories.map((cat, i) => (
                <div key={i} className="flex flex-col items-center cursor-pointer group">
                  <div className="w-20 h-20 bg-[#d4f1ed] rounded-full flex items-center justify-center overflow-hidden group-hover:bg-[#c8e6e0] group-hover:scale-110 transition-all shadow-sm">
                    <img src={cat.image} alt={cat.name} className="w-full h-full object-cover" />
                  </div>
                  <span className="font-bold text-slate-800 mt-3 text-sm whitespace-nowrap">{cat.name}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Best Offers Section */}
        <section className="px-6 lg:px-12 py-12">
          <div className="max-w-7xl mx-auto">
            <h2 className="text-xl font-black text-slate-900 mb-8">The Best Offers of the Day For You!</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {products.slice(0, 4).map((product) => (
                <Link key={product.id} href={`/product/${product.id}`} className="group block">
                  <div className="aspect-square bg-slate-50 rounded-[2.5rem] overflow-hidden mb-4 relative">
                    <img src={product.image_url} alt={product.name} className="w-full h-full object-cover transition-transform group-hover:scale-110" />
                    <button 
                      onClick={(e) => handleWishlist(product.id, e)}
                      className={`absolute top-4 right-4 w-8 h-8 bg-white rounded-full flex items-center justify-center font-bold text-lg ${
                        wishlistItems.includes(product.id) ? 'text-rose-500' : 'text-slate-400 hover:text-rose-500'
                      } transition-colors`}
                    >
                      {wishlistItems.includes(product.id) ? '♥' : '♡'}
                    </button>
                  </div>
                  <div className="flex justify-between items-start gap-4">
                    <div>
                      <h3 className="font-bold text-slate-900 group-hover:text-[#1a6b5e] transition-colors">{product.name}</h3>
                      <p className="text-xs text-slate-400 line-clamp-2">{product.description?.slice(0, 40)}...</p>
                      <div className="flex items-center gap-1 mt-2">
                        {[1, 2, 3, 4, 5].map(s => <span key={s} className="text-emerald-500 text-xs">★</span>)}
                        <span className="text-[10px] text-slate-400 font-bold ml-1">(121)</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="font-black text-slate-900 text-lg">₹{product.price}</span>
                      <button 
                        onClick={(e) => handleAddToCart(product.id, e)}
                        disabled={product.stock === 0}
                        className={`block mt-2 px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-tighter transition-all ${
                          product.stock === 0 
                            ? 'bg-slate-200 text-slate-400 cursor-not-allowed' 
                            : 'border border-slate-200 hover:bg-[#1a6b5e] hover:text-white'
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
        <section className="px-6 lg:px-12 py-12 bg-slate-50/50">
          <div className="max-w-7xl mx-auto">
            <h2 className="text-xl font-black text-slate-900 mb-8">Choose By Brand</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-4 gap-4">
              {brands.map((brand, i) => (
                <div key={i} className="bg-white p-6 rounded-2xl flex items-center gap-4 border border-slate-100 cursor-pointer hover:shadow-md transition-shadow">
                  <div className={`${brand.color} w-10 h-10 rounded-full flex items-center justify-center text-white font-black text-[10px]`}>{brand.name[0]}</div>
                  <div>
                    <h3 className="font-bold text-sm text-slate-900">{brand.name}</h3>
                    <p className="text-[10px] text-slate-400">Delivery within 24 hours</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Weekly Best Selling */}
        <section className="px-6 lg:px-12 py-12">
          <div className="max-w-7xl mx-auto">
            <h2 className="text-xl font-black text-slate-900 mb-8">Weekly Best-Selling Items</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {products.slice(4, 8).map((product) => (
                <div key={product.id} className="group">
                  <div className="aspect-square bg-slate-50 rounded-[2.5rem] overflow-hidden mb-4 relative">
                    <img src={product.image_url} alt={product.name} className="w-full h-full object-cover transition-transform group-hover:scale-110" />
                    <button className="absolute top-4 right-4 w-8 h-8 bg-white rounded-full flex items-center justify-center text-slate-400">♡</button>
                  </div>
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-bold text-slate-900">{product.name}</h3>
                      <p className="text-xs text-slate-400">{product.category}</p>
                    </div>
                    <div className="text-right">
                      <span className="font-black text-slate-900">₹{product.price}</span>
                      <button 
                        onClick={(e) => handleAddToCart(product.id, e)}
                        disabled={product.stock === 0}
                        className={`block mt-2 px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-tighter transition-all ${
                          product.stock === 0 
                            ? 'bg-slate-200 text-slate-400 cursor-not-allowed' 
                            : 'border border-slate-200 hover:bg-[#1a6b5e] hover:text-white'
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
        <section className="px-6 lg:px-12 py-12">
          <div className="max-w-7xl mx-auto bg-[#ffdd4a] rounded-[3rem] overflow-hidden flex flex-col md:flex-row items-center relative">
            <div className="p-12 lg:p-20 md:w-3/5 z-10">
              <h2 className="text-4xl lg:text-6xl font-black text-[#1a6b5e] mb-6">
                Get $199.00 back with 5% cash back.
              </h2>
              <p className="text-[#1a6b5e]/70 font-medium mb-10 max-w-md">
                Although it occasionally be problematic for the bank balance, I find that shopping is a rather calming pastime.
              </p>
              <button className="px-10 py-4 bg-[#1a6b5e] text-white font-bold rounded-full hover:bg-[#0f4c42] transition-all">
                Learn More
              </button>
            </div>
            <div className="md:w-2/5 h-full relative">
              <img src="https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&q=80&w=800" alt="Promo" className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-[#1a6b5e]/20"></div>
            </div>
          </div>
        </section>

        {/* Greatest Offers Today */}
        <section className="px-6 lg:px-12 py-12">
          <div className="max-w-7xl mx-auto">
            <h2 className="text-xl font-black text-slate-900 mb-8">The Greatest Offers for You Today</h2>
            <div className="flex gap-4 overflow-x-auto pb-8 scrollbar-hide">
              {['All Offers', 'Gadgets', 'Travel', 'Food', 'Beauty', 'Fashion'].map((filter, i) => (
                <button key={i} className={`px-6 py-2 rounded-full whitespace-nowrap font-bold text-sm transition-all ${i === 0 ? 'bg-[#1a6b5e] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
                  {filter}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {products.slice(0, 8).map((product) => (
                <div key={product.id} className="group">
                  <div className="aspect-square bg-slate-50 rounded-[2.5rem] overflow-hidden mb-4 relative">
                    <img src={product.image_url} alt={product.name} className="w-full h-full object-cover transition-transform group-hover:scale-110" />
                  </div>
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-bold text-slate-900">{product.name}</h3>
                      <p className="text-xs text-slate-400">{product.category}</p>
                    </div>
                    <div className="text-right">
                      <span className="font-black text-slate-900">₹{product.price}</span>
                      <button 
                        onClick={(e) => handleAddToCart(product.id, e)}
                        disabled={product.stock === 0}
                        className={`block mt-2 px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-tighter transition-all ${
                          product.stock === 0 
                            ? 'bg-slate-200 text-slate-400 cursor-not-allowed' 
                            : 'border border-slate-200 hover:bg-[#1a6b5e] hover:text-white'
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
      </main>

      {/* Footer */}
      <footer className="bg-slate-50 px-6 lg:px-12 py-20 border-t border-slate-100 mt-20">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="text-[#1a6b5e] flex items-center gap-2">
            <svg className="w-8 h-8" viewBox="0 0 24 24" fill="currentColor">
              <path d="M7 18c-1.1 0-1.99.9-1.99 2S5.9 22 7 22s2-.9 2-2-.9-2-2-2zM1 2v2h2l3.6 7.59-1.35 2.45c-.16.28-.25.61-.25.96 0 1.1.9 2 2 2h12v-2H7.42c-.14 0-.25-.11-.25-.25l.03-.12.9-1.63h7.45c.75 0 1.41-.41 1.75-1.03l3.58-6.49c.08-.14.12-.31.12-.48 0-.55-.45-1-1-1H5.21l-.94-2H1zm16 16c-1.1 0-1.99.9-1.99 2s.89 2 1.99 2 2-.9 2-2-.9-2-2-2z" />
            </svg>
            <span className="font-black text-2xl tracking-tighter">Shopping Basket</span>
          </div>
          <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">© 2024 Shopping Basket. All rights reserved.</p>
          <div className="flex gap-8">
            <Link href="#" className="text-slate-400 text-xs font-bold hover:text-[#1a6b5e]">Terms</Link>
            <Link href="#" className="text-slate-400 text-xs font-bold hover:text-[#1a6b5e]">Privacy</Link>
            <Link href="#" className="text-slate-400 text-xs font-bold hover:text-[#1a6b5e]">Cookies</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}

