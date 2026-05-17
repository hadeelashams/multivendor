'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import Navbar from '@/components/customer/Navbar'
import { getCurrentCustomer } from '@/lib/supabase/auth'
import { getCart, clearCart } from '@/lib/supabase/cart'
import { createOrder } from '@/lib/supabase/orders'
import { useRouter } from 'next/navigation'

export default function CheckoutPage() {
  const router = useRouter()
  const [customer, setCustomer] = useState<any>(null)
  const [items, setItems] = useState<any[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  
  // Form State
  const [address, setAddress] = useState({
    fullName: '',
    street: '',
    city: '',
    state: '',
    pincode: '',
    phone: ''
  })
  const [paymentMethod, setPaymentMethod] = useState('card')
  const [placingOrder, setPlacingOrder] = useState(false)
  const [orderPlaced, setOrderPlaced] = useState(false)

  useEffect(() => {
    async function fetchCart() {
      const result = await getCurrentCustomer()
      if (result.success && result.profile) {
        setCustomer(result.profile)
        
        const cartResult = await getCart(result.profile.id)
        if (cartResult.success) {
          setItems(cartResult.items)
          
          if (cartResult.items.length === 0) {
            router.push('/cart')
          }
          
          const cartTotal = cartResult.items.reduce((sum: number, item: any) => {
            return sum + (item.products?.price * item.quantity || 0)
          }, 0)
          setTotal(cartTotal)
        }
      } else {
        router.push('/login')
      }
      setLoading(false)
    }

    fetchCart()
  }, [router])

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!customer || items.length === 0) return
    setPlacingOrder(true)

    try {
      const orderInput = {
        userId: customer.id,
        subtotal: total,
        tax: total * 0.05,
        total: total * 1.05,
        paymentMethod: paymentMethod,
        address: {
          fullName: address.fullName,
          phone: address.phone,
          street: address.street,
          city: address.city,
          state: address.state,
          pincode: address.pincode
        },
        items: items.map(item => ({
          productId: item.products.id,
          productName: item.products.name,
          productPrice: item.products.price,
          quantity: item.quantity
        }))
      }

      const orderResult = await createOrder(orderInput)
      if (orderResult.success) {
        await clearCart(customer.id)
        setOrderPlaced(true)
      } else {
        alert('Failed to place order: ' + orderResult.message)
      }
    } catch (err: any) {
      console.error(err)
      alert('An unexpected error occurred: ' + err.message)
    } finally {
      setPlacingOrder(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <p className="text-slate-500 font-medium animate-pulse">Initializing Checkout...</p>
        </div>
      </div>
    )
  }

  if (orderPlaced) {
    return (
      <div className="min-h-screen bg-white flex flex-col">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
          <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mb-6">
            <svg className="w-12 h-12 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
            </svg>
          </div>
          <h1 className="text-4xl font-black text-slate-900 mb-4">Order Placed Successfully!</h1>
          <p className="text-slate-600 mb-8 max-w-md">Thank you for your purchase. We've received your order and will send you an email with the tracking details shortly.</p>
          <Link href="/product" className="px-8 py-3 bg-[#1a6b5e] text-white rounded-xl font-bold hover:bg-[#0f4c42] transition-all">
            Continue Shopping
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans flex flex-col">
      <Navbar />

      <main className="flex-1 bg-slate-50 py-12">
        <div className="max-w-6xl mx-auto px-6">
          <h1 className="text-4xl font-black text-slate-900 mb-8">Checkout</h1>
          
          <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-8">
              {/* Shipping Address */}
              <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
                <h2 className="text-2xl font-bold mb-6">1. Shipping Information</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <label className="block text-sm font-bold text-slate-700 mb-1">Full Name</label>
                    <input required type="text" value={address.fullName} onChange={e => setAddress({...address, fullName: e.target.value})} className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#1a6b5e] focus:border-transparent outline-none transition-all" placeholder="John Doe" />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-bold text-slate-700 mb-1">Street Address</label>
                    <input required type="text" value={address.street} onChange={e => setAddress({...address, street: e.target.value})} className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#1a6b5e] focus:border-transparent outline-none transition-all" placeholder="123 Main St" />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1">City</label>
                    <input required type="text" value={address.city} onChange={e => setAddress({...address, city: e.target.value})} className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#1a6b5e] focus:border-transparent outline-none transition-all" placeholder="Mumbai" />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1">State</label>
                    <input required type="text" value={address.state} onChange={e => setAddress({...address, state: e.target.value})} className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#1a6b5e] focus:border-transparent outline-none transition-all" placeholder="Maharashtra" />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1">PIN Code</label>
                    <input required type="text" value={address.pincode} onChange={e => setAddress({...address, pincode: e.target.value})} className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#1a6b5e] focus:border-transparent outline-none transition-all" placeholder="400001" />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1">Phone Number</label>
                    <input required type="tel" value={address.phone} onChange={e => setAddress({...address, phone: e.target.value})} className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#1a6b5e] focus:border-transparent outline-none transition-all" placeholder="+91 98765 43210" />
                  </div>
                </div>
              </div>

              {/* Payment Method */}
              <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
                <h2 className="text-2xl font-bold mb-6">2. Payment Method</h2>
                <div className="space-y-4">
                  <label className={`flex items-center p-4 border rounded-xl cursor-pointer transition-all ${paymentMethod === 'card' ? 'border-[#1a6b5e] bg-[#f0fffe]' : 'border-slate-200 hover:border-slate-300'}`}>
                    <input type="radio" name="payment" value="card" checked={paymentMethod === 'card'} onChange={() => setPaymentMethod('card')} className="w-5 h-5 text-[#1a6b5e] focus:ring-[#1a6b5e]" />
                    <span className="ml-3 font-medium">Credit / Debit Card</span>
                  </label>
                  <label className={`flex items-center p-4 border rounded-xl cursor-pointer transition-all ${paymentMethod === 'upi' ? 'border-[#1a6b5e] bg-[#f0fffe]' : 'border-slate-200 hover:border-slate-300'}`}>
                    <input type="radio" name="payment" value="upi" checked={paymentMethod === 'upi'} onChange={() => setPaymentMethod('upi')} className="w-5 h-5 text-[#1a6b5e] focus:ring-[#1a6b5e]" />
                    <span className="ml-3 font-medium">UPI</span>
                  </label>
                  <label className={`flex items-center p-4 border rounded-xl cursor-pointer transition-all ${paymentMethod === 'cod' ? 'border-[#1a6b5e] bg-[#f0fffe]' : 'border-slate-200 hover:border-slate-300'}`}>
                    <input type="radio" name="payment" value="cod" checked={paymentMethod === 'cod'} onChange={() => setPaymentMethod('cod')} className="w-5 h-5 text-[#1a6b5e] focus:ring-[#1a6b5e]" />
                    <span className="ml-3 font-medium">Cash on Delivery</span>
                  </label>
                </div>
                
                {paymentMethod === 'card' && (
                  <div className="mt-6 grid grid-cols-2 gap-4 animate-in fade-in slide-in-from-top-2">
                    <div className="col-span-2">
                      <label className="block text-sm font-bold text-slate-700 mb-1">Card Number</label>
                      <input type="text" className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#1a6b5e] outline-none" placeholder="0000 0000 0000 0000" />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-slate-700 mb-1">Expiry (MM/YY)</label>
                      <input type="text" className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#1a6b5e] outline-none" placeholder="MM/YY" />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-slate-700 mb-1">CVC</label>
                      <input type="text" className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#1a6b5e] outline-none" placeholder="123" />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Order Summary */}
            <div className="lg:col-span-1">
              <div className="bg-[#f0fffe] border border-[#d4f1ed] rounded-2xl p-6 sticky top-24">
                <h2 className="text-xl font-black text-slate-900 mb-6">Order Summary</h2>
                
                <div className="space-y-4 mb-6">
                  {items.map(item => (
                    <div key={item.id} className="flex gap-4">
                      <div className="w-16 h-16 bg-white rounded-lg overflow-hidden border border-slate-100 flex-shrink-0">
                        <img 
                          src={item.products?.image_url || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&q=80&w=100'} 
                          alt={item.products?.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 text-sm">
                        <p className="font-bold text-slate-900 line-clamp-1">{item.products?.name}</p>
                        <p className="text-slate-500">Qty: {item.quantity}</p>
                        <p className="font-bold mt-1">₹{(item.products?.price * item.quantity).toFixed(2)}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="space-y-3 mb-6 pt-6 border-t border-slate-200">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600">Subtotal</span>
                    <span className="font-bold">₹{total.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600">Shipping</span>
                    <span className="font-bold text-green-600">Free</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600">Tax</span>
                    <span className="font-bold">₹{(total * 0.05).toFixed(2)}</span>
                  </div>
                </div>
                
                <div className="flex justify-between mb-8 text-lg">
                  <span className="font-black">Total</span>
                  <span className="font-black text-[#1a6b5e]">₹{(total * 1.05).toFixed(2)}</span>
                </div>
                
                <button 
                  type="submit" 
                  disabled={placingOrder}
                  className="w-full bg-[#1a6b5e] text-white font-bold py-4 rounded-xl hover:bg-[#0f4c42] transition-all disabled:opacity-70 disabled:cursor-not-allowed flex justify-center items-center gap-2 shadow-lg shadow-[#1a6b5e]/20"
                >
                  {placingOrder ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Processing...
                    </>
                  ) : (
                    'Place Order'
                  )}
                </button>
                <p className="text-center text-xs text-slate-500 mt-4">Secure checkout powered by Stripe</p>
              </div>
            </div>
          </form>
        </div>
      </main>
    </div>
  )
}
