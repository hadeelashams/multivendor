'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Navbar from '@/components/customer/Navbar'
import { getCurrentCustomer } from '@/lib/supabase/auth'
import { getOrders } from '@/lib/supabase/orders'
import { addReview } from '@/lib/supabase/reviews'

export default function CustomerOrdersPage() {
  const [customer, setCustomer] = useState<any>(null)
  const [orders, setOrders] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  // Review Modal State
  const [selectedProduct, setSelectedProduct] = useState<any | null>(null)
  const [reviewRating, setReviewRating] = useState(5)
  const [reviewComment, setReviewComment] = useState('')
  const [submittingReview, setSubmittingReview] = useState(false)
  const [submittedProductIds, setSubmittedProductIds] = useState<string[]>([])

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedProduct) return
    if (reviewRating < 1 || reviewRating > 5) {
      alert('Please select a rating between 1 and 5')
      return
    }

    setSubmittingReview(true)
    const result = await addReview(selectedProduct.id, reviewRating, reviewComment)
    setSubmittingReview(false)

    if (result.success) {
      alert('Thank you! Your review has been submitted.')
      setSubmittedProductIds(prev => [...prev, selectedProduct.id])
      setReviewComment('')
      setReviewRating(5)
      setSelectedProduct(null)
    } else {
      alert('Could not submit review: ' + result.message)
    }
  }

  useEffect(() => {
    async function fetchOrders() {
      const result = await getCurrentCustomer()
      if (result.success && result.profile) {
        setCustomer(result.profile)
        const ordersResult = await getOrders(result.profile.id)
        if (ordersResult.success) {
          setOrders(ordersResult.orders)
        }
      }
      setLoading(false)
    }

    fetchOrders()
  }, [])

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <p className="text-slate-500 font-medium animate-pulse">Loading orders...</p>
        </div>
      </div>
    )
  }

  if (!customer) {
    return (
      <div className="min-h-screen bg-white flex flex-col">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
          <p className="text-slate-500 font-medium mb-4">Please log in to view your orders.</p>
          <Link href="/login" className="px-6 py-2 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700">
            Go to Login
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-4xl w-full mx-auto px-6 py-12">
        <h1 className="text-4xl font-black text-slate-900 mb-8">My Orders</h1>

        {orders.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 text-center border border-slate-100 shadow-sm">
            <p className="text-slate-500 font-medium mb-4">You haven't placed any orders yet.</p>
            <Link href="/product" className="px-6 py-2.5 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700">
              Start Shopping
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {orders.map((order) => (
              <div key={order.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                {/* Order Header */}
                <div className="bg-slate-50 px-6 py-4 border-b border-slate-100 flex flex-wrap justify-between items-center gap-4">
                  <div className="flex items-center gap-8">
                    <div>
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Order Placed</p>
                      <p className="text-sm font-bold text-slate-700">
                        {new Date(order.created_at).toLocaleDateString(undefined, { dateStyle: 'medium' })}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Total</p>
                      <p className="text-sm font-black text-blue-600">₹{order.total ? order.total.toFixed(2) : '0.00'}</p>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Order ID</p>
                      <p className="text-sm font-bold text-slate-700">{order.order_number}</p>
                    </div>
                  </div>
                  
                  <div>
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-black uppercase ${
                      order.status === 'delivered' 
                        ? 'bg-green-50 text-green-600' 
                        : order.status === 'shipped' 
                          ? 'bg-blue-50 text-blue-600' 
                          : 'bg-amber-50 text-amber-600'
                    }`}>
                      {order.status}
                    </span>
                  </div>
                </div>

                {/* Order Products */}
                <div className="p-6 divide-y divide-slate-100">
                  {order.order_items?.map((item: any) => (
                    <div key={item.id} className="py-4 first:pt-0 last:pb-0 flex items-center justify-between gap-6">
                      {/* Product Image */}
                      <div className="w-24 h-24 flex-shrink-0 bg-slate-100 rounded-lg overflow-hidden">
                        <img 
                          src={item.products?.image_url || 'https://via.placeholder.com/96'} 
                          alt={item.product_name} 
                          className="w-full h-full object-cover"
                        />
                      </div>
                      
                      {/* Product Details */}
                      <div className="flex-1">
                        <p className="font-bold text-slate-900">{item.product_name}</p>
                        <div className="flex items-center gap-3 mt-1">
                          <p className="text-xs text-slate-500">Qty: {item.quantity}</p>
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold uppercase ${
                            item.status === 'delivered' 
                              ? 'bg-green-50 text-green-600' 
                              : item.status === 'shipped' 
                                ? 'bg-blue-50 text-blue-600' 
                                : 'bg-amber-50 text-amber-600'
                          }`}>
                            {item.status}
                          </span>
                        </div>
                        
                        {/* Show review button if this item is delivered */}
                        {item.status === 'delivered' && (
                          <div className="mt-3">
                            {submittedProductIds.includes(item.product_id) ? (
                              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full">
                                ✅ Review Submitted
                              </span>
                            ) : (
                              <button
                                onClick={() => setSelectedProduct({ id: item.product_id, name: item.product_name, image: item.products?.image_url })}
                                className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:text-white bg-blue-50 hover:bg-blue-600 border border-blue-200 hover:border-blue-600 px-3 py-1.5 rounded-xl transition-all active:scale-95 shadow-sm"
                              >
                                ✍️ Write a Review
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Price */}
                      <div className="text-right">
                        <p className="font-bold text-slate-900">₹{(item.product_price * item.quantity).toFixed(2)}</p>
                        <p className="text-xs text-slate-400">₹{item.product_price.toFixed(2)} each</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Review Submission Modal */}
      {selectedProduct && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div 
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-md transition-opacity"
            onClick={() => setSelectedProduct(null)}
          ></div>
          
          <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-lg overflow-hidden flex flex-col relative z-10 animate-in fade-in zoom-in duration-300 border border-slate-100">
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-xl font-black text-slate-900 tracking-tight">Write a Review</h3>
                <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-1">Share your product experience</p>
              </div>
              <button
                onClick={() => setSelectedProduct(null)}
                className="w-10 h-10 bg-slate-100 hover:bg-slate-200 rounded-full flex items-center justify-center text-slate-500 transition-all font-bold"
              >
                ✕
              </button>
            </div>

            {/* Modal Body / Form */}
            <form onSubmit={handleSubmitReview} className="p-6 space-y-6">
              {/* Product Info Summary */}
              <div className="flex items-center gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-100">
                <div className="w-16 h-16 bg-slate-200 rounded-xl overflow-hidden flex-shrink-0">
                  <img 
                    src={selectedProduct.image || 'https://via.placeholder.com/96'} 
                    alt={selectedProduct.name} 
                    className="w-full h-full object-cover" 
                  />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-0.5">Reviewing product</p>
                  <p className="text-sm font-black text-slate-800 line-clamp-1">{selectedProduct.name}</p>
                </div>
              </div>

              {/* Rating Star Selection */}
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Overall Rating</label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      className="text-4xl focus:outline-none transition-transform hover:scale-125 active:scale-95 animate-in"
                    >
                      <span className={star <= reviewRating ? 'text-amber-400' : 'text-slate-200'}>★</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Comment text area */}
              <div>
                <label htmlFor="modal-comment" className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Your Feedback</label>
                <textarea
                  id="modal-comment"
                  rows={4}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="How is the quality, packaging, and delivery? Would you recommend this product?"
                  className="w-full px-4 py-3 bg-slate-50/50 border border-slate-200 rounded-2xl text-sm placeholder:text-slate-400 text-slate-800 outline-none focus:border-blue-500 focus:bg-white focus:ring-1 focus:ring-blue-500 transition-all font-medium"
                  required
                ></textarea>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="flex-1 py-3.5 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-400 text-white font-bold rounded-2xl transition-all flex items-center justify-center gap-2 shadow-md shadow-blue-200"
                >
                  {submittingReview && <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>}
                  Submit Review
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedProduct(null)}
                  className="px-6 py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-2xl transition-all"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
