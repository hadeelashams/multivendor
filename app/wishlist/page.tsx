'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Navbar from '@/components/customer/Navbar'
import { getCurrentCustomer } from '@/lib/supabase/auth'
import { getWishlist, removeFromWishlist, addToCart } from '@/lib/supabase/cart'

export default function WishlistPage() {
  const [items, setItems] = useState<any[]>([])
  const [customer, setCustomer] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchWishlist() {
      const result = await getCurrentCustomer()
      if (result.success && result.profile) {
        setCustomer(result.profile)
        
        const wishlistResult = await getWishlist(result.profile.id)
        if (wishlistResult.success) {
          setItems(wishlistResult.items)
        }
      }
      setLoading(false)
    }

    fetchWishlist()
  }, [])

  const handleRemove = async (itemId: string) => {
    if (!customer) return
    
    const result = await removeFromWishlist(customer.id, itemId)
    if (result.success) {
      setItems(items.filter(item => item.id !== itemId))
    }
  }

  const handleAddToCart = async (productId: string) => {
    if (!customer) return
    
    const result = await addToCart(customer.id, productId, 1)
    if (result.success) {
      alert('Product added to cart!')
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <p className="text-slate-500 font-medium">Loading wishlist...</p>
        </div>
      </div>
    )
  }

  if (!customer) {
    return (
      <div className="min-h-screen bg-white flex flex-col">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center">
          <p className="text-slate-500 font-medium mb-4">Please login to view your wishlist</p>
          <Link href="/login" className="px-6 py-2 bg-[#1a6b5e] text-white rounded-lg font-bold hover:bg-[#0f4c42]">
            Go to Login
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans flex flex-col">
      <Navbar />

      <main className="flex-1">
        <section className="bg-gradient-to-r from-[#d4f1ed] to-[#c8e6e0] px-6 lg:px-12 py-12">
          <div className="max-w-7xl mx-auto">
            <h1 className="text-5xl font-black text-[#0f4c42] mb-2">My Wishlist</h1>
            <p className="text-[#1a6b5e] font-medium">{items.length} item{items.length !== 1 ? 's' : ''} saved</p>
          </div>
        </section>

        <section className="px-6 lg:px-12 py-12">
          <div className="max-w-7xl mx-auto">
            {items.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-slate-500 font-medium mb-4">Your wishlist is empty</p>
                <Link href="/product" className="px-6 py-2 bg-[#1a6b5e] text-white rounded-lg font-bold hover:bg-[#0f4c42]">
                  Browse Products
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
                {items.map(item => (
                  <div key={item.id} className="group">
                    <Link href={`/product/${item.products?.id}`}>
                      <div className="aspect-square bg-slate-100 rounded-2xl overflow-hidden mb-4 relative shadow-sm hover:shadow-lg transition-shadow">
                        <img
                          src={item.products?.image_url || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&q=80&w=400'}
                          alt={item.products?.name}
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                        />
                      </div>

                      <div className="space-y-2">
                        <h3 className="font-bold text-slate-900 line-clamp-2 group-hover:text-[#1a6b5e] transition-colors">{item.products?.name}</h3>
                        <p className="text-xs text-slate-500">{item.products?.category}</p>
                        <p className="text-sm text-slate-600 line-clamp-2">{item.products?.description}</p>

                        <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                          <div className="flex flex-col">
                            <span className="text-lg font-black text-[#1a6b5e]">₹{item.products?.price.toFixed(2)}</span>
                            <span className="text-[10px] text-slate-400 font-bold">{item.products?.stock} in stock</span>
                          </div>
                        </div>
                      </div>
                    </Link>

                    <div className="flex gap-2 mt-4">
                      <button
                        onClick={() => handleAddToCart(item.products?.id)}
                        disabled={item.products?.stock === 0}
                        className={`flex-1 px-4 py-2 rounded-lg font-bold text-sm transition-all ${
                          item.products?.stock === 0
                            ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                            : 'bg-[#1a6b5e] text-white hover:bg-[#0f4c42] active:scale-95'
                        }`}
                      >
                        Add to Cart
                      </button>
                      <button
                        onClick={() => handleRemove(item.id)}
                        className="px-4 py-2 border border-rose-500 text-rose-500 rounded-lg font-bold hover:bg-rose-50 transition-all"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  )
}
