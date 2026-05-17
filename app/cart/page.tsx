'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Navbar from '@/components/customer/Navbar'
import { getCurrentCustomer } from '@/lib/supabase/auth'
import { getCart, removeFromCart, updateCartQuantity, clearCart } from '@/lib/supabase/cart'

export default function CartPage() {
  const [items, setItems] = useState<any[]>([])
  const [customer, setCustomer] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [total, setTotal] = useState(0)

  useEffect(() => {
    async function fetchCart() {
      const result = await getCurrentCustomer()
      if (result.success && result.profile) {
        setCustomer(result.profile)
        
        const cartResult = await getCart(result.profile.id)
        if (cartResult.success) {
          setItems(cartResult.items)
          
          // Calculate total
          const cartTotal = cartResult.items.reduce((sum: number, item: any) => {
            return sum + (item.products?.price * item.quantity || 0)
          }, 0)
          setTotal(cartTotal)
        }
      }
      setLoading(false)
    }

    fetchCart()
  }, [])

  const handleRemove = async (itemId: string) => {
    if (!customer) return
    
    const result = await removeFromCart(customer.id, itemId)
    if (result.success) {
      setItems(items.filter(item => item.id !== itemId))
    }
  }

  const handleUpdateQuantity = async (itemId: string, newQuantity: number) => {
    if (!customer || newQuantity < 1) return
    
    const result = await updateCartQuantity(customer.id, itemId, newQuantity)
    if (result.success) {
      const updatedItems = items.map(item => 
        item.id === itemId ? { ...item, quantity: newQuantity } : item
      )
      setItems(updatedItems)
    }
  }

  const handleClearCart = async () => {
    if (!customer) return
    if (window.confirm('Clear entire cart?')) {
      const result = await clearCart(customer.id)
      if (result.success) {
        setItems([])
        setTotal(0)
      }
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <p className="text-slate-500 font-medium">Loading cart...</p>
        </div>
      </div>
    )
  }

  if (!customer) {
    return (
      <div className="min-h-screen bg-white flex flex-col">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center">
          <p className="text-slate-500 font-medium mb-4">Please login to view your cart</p>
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
            <h1 className="text-5xl font-black text-[#0f4c42] mb-2">Shopping Cart</h1>
            <p className="text-[#1a6b5e] font-medium">{items.length} item{items.length !== 1 ? 's' : ''} in cart</p>
          </div>
        </section>

        <section className="px-6 lg:px-12 py-12">
          <div className="max-w-7xl mx-auto">
            {items.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-slate-500 font-medium mb-4">Your cart is empty</p>
                <Link href="/product" className="px-6 py-2 bg-[#1a6b5e] text-white rounded-lg font-bold hover:bg-[#0f4c42]">
                  Continue Shopping
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Cart Items */}
                <div className="lg:col-span-2 space-y-4">
                  {items.map(item => (
                    <div key={item.id} className="border border-slate-200 rounded-lg p-6 flex gap-4">
                      <div className="w-24 h-24 bg-slate-100 rounded-lg overflow-hidden flex-shrink-0">
                        <img 
                          src={item.products?.image_url || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&q=80&w=100'} 
                          alt={item.products?.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      
                      <div className="flex-1">
                        <h3 className="font-bold text-slate-900 mb-1">{item.products?.name}</h3>
                        <p className="text-sm text-slate-500 mb-3">₹{item.products?.price}</p>
                        
                        <div className="flex items-center gap-3">
                          <div className="flex items-center border border-slate-300 rounded-lg">
                            <button 
                              onClick={() => handleUpdateQuantity(item.id, item.quantity - 1)}
                              className="px-3 py-1 hover:bg-slate-100"
                            >
                              −
                            </button>
                            <span className="px-4 font-bold">{item.quantity}</span>
                            <button 
                              onClick={() => handleUpdateQuantity(item.id, item.quantity + 1)}
                              className="px-3 py-1 hover:bg-slate-100"
                            >
                              +
                            </button>
                          </div>
                          
                          <button
                            onClick={() => handleRemove(item.id)}
                            className="text-rose-500 text-sm font-bold hover:underline ml-auto"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                      
                      <div className="text-right font-bold">
                        ₹{(item.products?.price * item.quantity).toFixed(2)}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Cart Summary */}
                <div className="bg-[#f0fffe] border border-[#d4f1ed] rounded-xl p-6 h-fit">
                  <h2 className="font-black text-slate-900 mb-6">Order Summary</h2>
                  
                  <div className="space-y-3 mb-6 pb-6 border-b border-slate-200">
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600">Subtotal</span>
                      <span className="font-bold">₹{total.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600">Shipping</span>
                      <span className="font-bold">Free</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600">Tax</span>
                      <span className="font-bold">₹{(total * 0.05).toFixed(2)}</span>
                    </div>
                  </div>
                  
                  <div className="flex justify-between mb-6 text-lg">
                    <span className="font-black">Total</span>
                    <span className="font-black text-[#1a6b5e]">₹{(total * 1.05).toFixed(2)}</span>
                  </div>
                  
                  <Link href="/checkout" className="w-full block text-center bg-[#1a6b5e] text-white font-bold py-3 rounded-lg hover:bg-[#0f4c42] transition-all mb-3">
                    Proceed to Checkout
                  </Link>
                  
                  <button
                    onClick={handleClearCart}
                    className="w-full border border-slate-300 text-slate-900 font-bold py-3 rounded-lg hover:bg-slate-50 transition-all"
                  >
                    Clear Cart
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  )
}
