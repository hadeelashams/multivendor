'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Navbar from '@/components/customer/Navbar'
import { getCurrentCustomer } from '@/lib/supabase/auth'
import { getOrders } from '@/lib/supabase/orders'

export default function CustomerOrdersPage() {
  const [customer, setCustomer] = useState<any>(null)
  const [orders, setOrders] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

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
                        <p className="text-xs text-slate-500 mt-1">Quantity: {item.quantity}</p>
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
    </div>
  )
}
