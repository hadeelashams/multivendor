'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { getCurrentSeller, logoutSeller } from '@/lib/supabase/auth'
import { getSellerProducts } from '@/lib/supabase/products'
import ProductForm from '@/components/seller/ProductForm'
import { getSellerOrders, updateOrderStatus } from '@/lib/supabase/orders'

/**
 * Seller Dashboard Page
 * A premium, responsive dashboard for sellers to manage their business.
 */
export default function SellerDashboardPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [seller, setSeller] = useState<any>(null)
  const [products, setProducts] = useState<any[]>([])
  const [loggingOut, setLoggingOut] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [showProfileModal, setShowProfileModal] = useState(false)
  const [showAddProductModal, setShowAddProductModal] = useState(false)
  const [activeTab, setActiveTab] = useState('Dashboard')
  const [productCount, setProductCount] = useState(0)
  const [sellerOrders, setSellerOrders] = useState<any[]>([])
  const [ordersLoading, setOrdersLoading] = useState(false)

  const loadSellerData = useCallback(async () => {
    let isMounted = true
    try {
      setLoading(true)
      const result = await getCurrentSeller()

      if (!isMounted) return

      if (result.success) {
        setSeller({
          profile: result.profile,
          sellerProfile: result.sellerProfile,
        })

        // Fetch products
        const productsResult = await getSellerProducts(result.profile.id)
        if (productsResult.success && productsResult.products) {
          setProducts(productsResult.products)
          setProductCount(productsResult.products.length)
        }
      } else {
        setError(result.error || 'Session expired. Redirecting...')
        setTimeout(() => {
          if (isMounted) router.push('/seller/login')
        }, 2000)
      }
    } catch (err) {
      if (isMounted) {
        setError('An unexpected error occurred')
        console.error('Error loading seller data:', err)
      }
    } finally {
      if (isMounted) setLoading(false)
    }
    return () => { isMounted = false }
  }, [router])

  useEffect(() => {
    const cleanup = loadSellerData()
    return () => {
      // @ts-ignore
      if (cleanup && typeof cleanup === 'function') cleanup()
    }
  }, [loadSellerData])

  const loadSellerOrders = useCallback(async () => {
    if (!seller?.profile?.id) return
    setOrdersLoading(true)
    const result = await getSellerOrders(seller.profile.id)
    if (result.success) {
      setSellerOrders(result.orders)
    }
    setOrdersLoading(false)
  }, [seller])

  useEffect(() => {
    if (activeTab === 'Orders') {
      loadSellerOrders()
    }
  }, [activeTab, loadSellerOrders])

  const handleUpdateStatus = async (orderId: string, newStatus: string) => {
    const result = await updateOrderStatus(orderId, newStatus)
    if (result.success) {
      loadSellerOrders()
      alert('Order status updated successfully!')
    } else {
      alert('Failed to update status: ' + result.message)
    }
  }

  const handleLogout = async () => {
    if (loggingOut) return
    setLoggingOut(true)
    try {
      const result = await logoutSeller()
      if (result.success) {
        router.push('/seller/login')
      } else {
        setError(result.error || 'Failed to logout')
        setLoggingOut(false)
      }
    } catch (err) {
      setError('An unexpected error occurred during logout')
      console.error('Logout error:', err)
      setLoggingOut(false)
    }
  }

  const handleProductAdded = () => {
    setShowAddProductModal(false)
    loadSellerData() // Refresh dashboard data
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center">
          <div className="relative w-16 h-16">
            <div className="absolute inset-0 border-4 border-indigo-100 rounded-full"></div>
            <div className="absolute inset-0 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
          </div>
          <p className="mt-6 text-slate-500 font-medium animate-pulse">Loading your dashboard...</p>
        </div>
      </div>
    )
  }

  if (error && !seller) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-10 text-center border border-slate-100">
          <div className="w-20 h-20 bg-red-50 text-red-500 rounded-full flex items-center justify-center text-4xl mx-auto mb-6">
            ⚠️
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mb-2">Access Denied</h1>
          <p className="text-slate-600 mb-8">{error}</p>
          <div className="h-1 w-full bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-red-500 animate-[loading_2s_ease-in-out_infinite]"></div>
          </div>
        </div>
      </div>
    )
  }

  if (!seller) return null

  const { profile, sellerProfile } = seller

  const navigationItems = [
    { id: 'Dashboard', icon: (props: any) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="9"></rect><rect x="14" y="3" width="7" height="5"></rect><rect x="14" y="12" width="7" height="9"></rect><rect x="3" y="16" width="7" height="5"></rect></svg>, label: 'Dashboard', href: '#' },
    { id: 'Stores', icon: (props: any) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg>, label: 'Store Management', href: '#' },
    { id: 'Products', icon: (props: any) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path><polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline><line x1="12" y1="22.08" x2="12" y2="12"></line></svg>, label: 'Products', href: '/seller/products' },
    { id: 'Orders', icon: (props: any) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="21" r="1"></circle><circle cx="20" cy="21" r="1"></circle><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path></svg>, label: 'Orders', href: '#' },
    { id: 'Customers', icon: (props: any) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>, label: 'Customers', href: '#' },
  ]

  const stats = [
    { label: 'Total Revenue', value: '$0.00', change: '+0%', icon: '💰', color: 'bg-emerald-500' },
    { label: 'Active Orders', value: '0', change: 'Stable', icon: '📦', color: 'bg-blue-500' },
    { label: 'Total Products', value: productCount.toString(), change: `+${productCount > 0 ? '100%' : '0%'}`, icon: '🏷️', color: 'bg-amber-500' },
    { label: 'Average Rating', value: '0.0', change: 'No reviews', icon: '⭐', color: 'bg-purple-500' },
  ]

  return (
    <div className="flex h-screen bg-[#f8fafc] text-slate-900 font-sans">
      {/* Sidebar Overlay for Mobile */}
      {!sidebarOpen && (
        <div 
          className="lg:hidden fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-40"
          onClick={() => setSidebarOpen(true)}
        ></div>
      )}

      {/* Sidebar */}
      <aside
        className={`${
          sidebarOpen ? 'w-72' : 'w-24'
        } bg-white border-r border-slate-200 transition-all duration-500 ease-in-out flex flex-col z-50 fixed lg:relative h-full`}
      >
        {/* Brand Logo */}
        <div className="h-20 flex items-center px-6 border-b border-slate-50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-tr from-indigo-600 to-violet-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-200 flex-shrink-0 transition-transform hover:scale-105 active:scale-95 cursor-pointer">
              <span className="text-white font-black text-xl">S</span>
            </div>
            {sidebarOpen && (
              <div className="flex flex-col">
                <span className="font-bold text-lg tracking-tight bg-gradient-to-r from-slate-900 to-slate-600 bg-clip-text text-transparent">
                  Multivendor
                </span>
                <span className="text-[10px] uppercase tracking-widest font-bold text-indigo-500 -mt-1">
                  Seller Dashboard
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-6 px-4 space-y-1 custom-scrollbar">
          {navigationItems.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              onClick={() => setActiveTab(item.id)}
              className={`group flex items-center gap-4 px-4 py-3.5 rounded-xl transition-all duration-200 relative ${
                activeTab === item.id
                  ? 'bg-indigo-50 text-indigo-700 shadow-sm'
                  : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <item.icon className={`w-5 h-5 flex-shrink-0 ${activeTab === item.id ? 'text-indigo-600' : 'text-slate-400 group-hover:text-slate-600'}`} />
              {sidebarOpen && <span className="font-semibold text-sm">{item.label}</span>}
              {activeTab === item.id && sidebarOpen && (
                <div className="absolute right-2 w-1.5 h-1.5 rounded-full bg-indigo-600"></div>
              )}
            </Link>
          ))}
        </nav>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-slate-100 bg-slate-50/50">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="w-full flex items-center justify-center p-3 hover:bg-white hover:shadow-sm rounded-xl transition-all text-slate-400 hover:text-indigo-600 group"
          >
            <svg 
              className={`w-6 h-6 transition-transform duration-500 ${sidebarOpen ? '' : 'rotate-180'}`} 
              fill="none" viewBox="0 0 24 24" stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
            </svg>
            {sidebarOpen && <span className="ml-3 font-medium text-sm">Collapse Menu</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        {/* Header */}
        <header className="h-20 bg-white/80 backdrop-blur-md border-b border-slate-200 px-8 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="lg:hidden p-2 text-slate-500 hover:bg-slate-100 rounded-lg"
            >
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">{activeTab}</h1>
              <p className="text-xs text-slate-400 font-medium">Updated just now</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Search - Hidden on mobile */}
            <div className="hidden md:flex items-center bg-slate-100 px-4 py-2 rounded-full border border-transparent focus-within:border-indigo-300 focus-within:bg-white transition-all w-64 group">
              <svg className="w-4 h-4 text-slate-400 group-focus-within:text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input type="text" placeholder="Search anything..." className="bg-transparent border-none focus:ring-0 text-sm ml-2 w-full placeholder:text-slate-400 text-slate-700 outline-none" />
            </div>

            <div className="h-8 w-[1px] bg-slate-200 mx-2"></div>

            <button className="relative p-2 text-slate-400 hover:text-indigo-600 transition-colors">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
              <span className="absolute top-2 right-2 w-2 h-2 bg-pink-500 rounded-full border-2 border-white"></span>
            </button>

            {/* Profile Menu */}
            <div className="flex items-center gap-3 pl-4">
              <div className="hidden md:block text-right">
                <p className="text-sm font-bold text-slate-900 leading-none mb-1">{profile.full_name}</p>
                <p className="text-[10px] font-bold text-indigo-500 uppercase tracking-tighter">{sellerProfile.business_name}</p>
              </div>
              <button
                onClick={() => setShowProfileModal(true)}
                className="w-10 h-10 rounded-xl bg-gradient-to-tr from-pink-500 to-rose-500 flex items-center justify-center text-white font-black shadow-md hover:shadow-lg transition-all active:scale-95 overflow-hidden"
              >
                {profile.avatar_url ? (
                  <img src={profile.avatar_url} alt="" className="w-full h-full object-cover" />
                ) : (
                  profile.full_name.charAt(0).toUpperCase()
                )}
              </button>
              
              <button
                onClick={handleLogout}
                disabled={loggingOut}
                className="p-2 text-slate-400 hover:text-red-500 transition-colors group"
                title="Sign Out"
              >
                <svg 
                  className={`w-5 h-5 ${loggingOut ? 'animate-pulse' : ''}`} 
                  fill="none" viewBox="0 0 24 24" stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
              </button>
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto p-8 lg:p-10 custom-scrollbar">
          <div className="max-w-7xl mx-auto space-y-10">
            {activeTab === 'Dashboard' && (
              <>
                {/* Welcome Section */}
            <div className="relative overflow-hidden bg-indigo-600 rounded-3xl p-8 lg:p-10 text-white shadow-2xl shadow-indigo-200">
              <div className="relative z-10 max-w-2xl">
                <span className="inline-block px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-[10px] font-bold uppercase tracking-widest mb-4">
                  Merchant Portal
                </span>
                <h2 className="text-3xl lg:text-4xl font-bold mb-4 tracking-tight">
                  Welcome back, {profile.full_name.split(' ')[0]}! 👋
                </h2>
                <p className="text-indigo-100 text-lg font-medium opacity-90 leading-relaxed mb-8">
                  Your business <span className="text-white font-bold">{sellerProfile.business_name}</span> is looking great today. You have <span className="text-white font-bold">{productCount}</span> products listed on the platform.
                </p>
                <div className="flex flex-wrap gap-4">
                  <button
                    onClick={() => setShowAddProductModal(true)}
                    className="px-6 py-3 bg-white text-indigo-600 font-bold rounded-xl hover:bg-indigo-50 transition-all flex items-center gap-2 group"
                  >
                    <svg className="w-5 h-5 transition-transform group-hover:rotate-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    Add New Product
                  </button>
                  <button className="px-6 py-3 bg-indigo-500/50 backdrop-blur-md text-white font-bold rounded-xl hover:bg-indigo-500/70 transition-all border border-indigo-400/30">
                    View Analytics
                  </button>
                </div>
              </div>

              {/* Decorative elements */}
              <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 rounded-full blur-3xl -mr-20 -mt-20"></div>
              <div className="absolute bottom-0 left-0 w-64 h-64 bg-indigo-400/20 rounded-full blur-2xl -ml-20 -mb-20"></div>
              <svg className="absolute right-10 bottom-0 w-64 h-64 text-white/5 opacity-50" viewBox="0 0 24 24" fill="currentColor">
                <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V5h14v14zM7 10h2v7H7zm4-3h2v10h-2zm4 6h2v4h-2z" />
              </svg>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {stats.map((stat, idx) => (
                <div
                  key={idx}
                  className="bg-white rounded-2xl p-6 border border-slate-100 hover:border-indigo-100 transition-all hover:shadow-xl hover:shadow-slate-200/50 group cursor-default"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className={`w-12 h-12 ${stat.color} rounded-xl flex items-center justify-center text-xl shadow-lg shadow-${stat.color.split('-')[1]}-200/50 group-hover:scale-110 transition-transform`}>
                      {stat.icon}
                    </div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest bg-slate-50 px-2 py-1 rounded">
                      Stats
                    </span>
                  </div>
                  <div>
                    <p className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-1">{stat.label}</p>
                    <div className="flex items-baseline gap-2">
                      <p className="text-2xl font-black text-slate-900 tracking-tight">{stat.value}</p>
                      <p className={`text-[10px] font-bold ${stat.change.includes('+') ? 'text-emerald-500' : 'text-slate-400'}`}>
                        {stat.change}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Content Sections */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Recently Added Products */}
              <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
                <div className="p-6 border-b border-slate-50 flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-slate-900">Recently Added Products</h3>
                    <p className="text-xs text-slate-400">Manage your latest inventory items</p>
                  </div>
                  <button className="text-indigo-600 text-xs font-bold hover:underline">View All</button>
                </div>
                
                {products.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="bg-slate-50/50">
                          <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Product</th>
                          <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Category</th>
                          <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Price</th>
                          <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Stock</th>
                          <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50">
                        {products.slice(0, 5).map((product) => (
                          <tr key={product.id} className="hover:bg-slate-50 transition-colors group">
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-slate-100 rounded-lg overflow-hidden flex-shrink-0">
                                  {product.image_url ? (
                                    <img src={product.image_url} alt="" className="w-full h-full object-cover" />
                                  ) : (
                                    <div className="w-full h-full flex items-center justify-center text-slate-300">📦</div>
                                  )}
                                </div>
                                <span className="font-bold text-slate-700 text-sm">{product.name}</span>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2 py-1 rounded-md">{product.category}</span>
                            </td>
                            <td className="px-6 py-4">
                              <span className="font-bold text-slate-900 text-sm">₹{product.price.toFixed(2)}</span>
                            </td>
                            <td className="px-6 py-4">
                              <span className={`text-sm font-bold ${product.stock < 10 ? 'text-rose-500' : 'text-slate-600'}`}>{product.stock}</span>
                            </td>
                            <td className="px-6 py-4">
                              <span className="inline-flex items-center px-2 py-1 rounded-full text-[10px] font-black uppercase bg-emerald-50 text-emerald-600">
                                {product.status || 'Active'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="p-10 text-center">
                    <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-300">
                      <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                      </svg>
                    </div>
                    <p className="text-slate-500 font-medium">No products listed yet</p>
                    <p className="text-xs text-slate-400 mt-1">Start your business by adding your first product.</p>
                    <button 
                      onClick={() => setShowAddProductModal(true)}
                      className="mt-6 text-indigo-600 font-bold text-sm hover:underline"
                    >
                      Add Product Now
                    </button>
                  </div>
                )}
              </div>

              {/* Business Overview */}
              <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6">
                <h3 className="font-bold text-slate-900 mb-6">Business Health</h3>
                <div className="space-y-6">
                  <div>
                    <div className="flex justify-between text-xs font-bold mb-2">
                      <span className="text-slate-500 uppercase tracking-widest">Inventory Level</span>
                      <span className="text-indigo-600">{productCount > 0 ? 'High' : 'N/A'}</span>
                    </div>
                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div className={`h-full bg-indigo-500 rounded-full transition-all duration-1000 ${productCount > 0 ? 'w-[75%]' : 'w-0'}`}></div>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs font-bold mb-2">
                      <span className="text-slate-500 uppercase tracking-widest">Order Completion</span>
                      <span className="text-emerald-500">100%</span>
                    </div>
                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-500 rounded-full w-full"></div>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs font-bold mb-2">
                      <span className="text-slate-500 uppercase tracking-widest">Profile Completion</span>
                      <span className="text-amber-500">95%</span>
                    </div>
                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-amber-500 rounded-full w-[95%]"></div>
                    </div>
                  </div>
                </div>

                <div className="mt-10 p-4 bg-indigo-50 rounded-2xl">
                  <div className="flex gap-3">
                    <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white flex-shrink-0">
                      💡
                    </div>
                    <div>
                      <p className="text-xs font-bold text-indigo-900 mb-1">Growth Tip</p>
                      <p className="text-[11px] text-indigo-700 leading-relaxed">
                        Add high-quality photos to your products to increase conversion rates by up to 35%.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {activeTab === 'Orders' && (
          <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden p-8">
            <div className="flex items-center justify-between mb-8 pb-6 border-b border-slate-100">
              <div>
                <h3 className="text-xl font-bold text-slate-900">Store Orders</h3>
                <p className="text-sm text-slate-400">Manage orders placed for your products</p>
              </div>
              <button 
                onClick={loadSellerOrders} 
                className="px-4 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl font-bold text-xs transition-all flex items-center gap-2"
              >
                Refresh Orders
              </button>
            </div>

            {ordersLoading ? (
              <div className="py-12 flex justify-center items-center">
                <div className="w-8 h-8 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin"></div>
              </div>
            ) : sellerOrders.length === 0 ? (
              <div className="py-12 text-center text-slate-500 font-medium">
                No orders have been placed for your products yet.
              </div>
            ) : (
              <div className="space-y-6">
                {sellerOrders.map(order => (
                  <div key={order.id} className="border border-slate-100 rounded-2xl overflow-hidden shadow-sm">
                    {/* Header */}
                    <div className="bg-slate-50 px-6 py-4 flex flex-wrap justify-between items-center gap-4 border-b border-slate-100">
                      <div className="flex items-center gap-6">
                        <div>
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Order #</p>
                          <p className="text-sm font-bold text-slate-800">{order.order_number}</p>
                        </div>
                        <div>
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Placed On</p>
                          <p className="text-sm font-bold text-slate-800">
                            {new Date(order.created_at).toLocaleDateString(undefined, { dateStyle: 'medium' })}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Payment Method</p>
                          <p className="text-sm font-bold text-slate-800 uppercase">{order.payment_method}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-4">
                        <span className="text-xs font-bold text-slate-400 uppercase">Status:</span>
                        <select 
                          value={order.status}
                          onChange={(e) => handleUpdateStatus(order.id, e.target.value)}
                          className="px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:border-indigo-500 cursor-pointer"
                        >
                          <option value="pending">Pending</option>
                          <option value="processing">Processing</option>
                          <option value="shipped">Shipped</option>
                          <option value="delivered">Delivered</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </div>
                    </div>

                    {/* Order Details Body */}
                    <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-3">Items Ordered</h4>
                        <div className="space-y-3">
                          {order.items.map((item: any) => (
                            <div key={item.id} className="flex justify-between items-center bg-slate-50 p-3 rounded-xl">
                              <div>
                                <p className="text-sm font-bold text-slate-800">{item.product_name}</p>
                                <p className="text-xs text-slate-500">Qty: {item.quantity} × ₹{item.product_price.toFixed(2)}</p>
                              </div>
                              <p className="text-sm font-black text-slate-900">₹{item.subtotal.toFixed(2)}</p>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div>
                        <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-3">Shipping Details</h4>
                        <div className="bg-slate-50 p-4 rounded-xl space-y-2 text-xs font-medium text-slate-700">
                          <p className="font-bold text-slate-900 text-sm">{order.shipping_address?.full_name}</p>
                          <p>📞 {order.shipping_address?.phone}</p>
                          <p>🏠 {order.shipping_address?.address_line_1}</p>
                          <p>{order.shipping_address?.city}, {order.shipping_address?.state} - {order.shipping_address?.postal_code}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </main>
      </div>

      {/* Add Product Modal */}
      {showAddProductModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div 
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-md transition-opacity"
            onClick={() => setShowAddProductModal(false)}
          ></div>
          
          <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col relative z-10 animate-in fade-in zoom-in duration-300">
            {/* Modal Header */}
            <div className="p-8 border-b border-slate-100 flex items-center justify-between flex-shrink-0 bg-white">
              <div>
                <h2 className="text-2xl font-black text-slate-900 tracking-tight">Add New Product</h2>
                <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-1">Fill in the details to list your product</p>
              </div>
              <button
                onClick={() => setShowAddProductModal(false)}
                className="w-10 h-10 bg-slate-100 hover:bg-slate-200 rounded-full flex items-center justify-center text-slate-500 transition-all"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
              <ProductForm 
                sellerId={profile.id}
                onSuccess={handleProductAdded}
                onCancel={() => setShowAddProductModal(false)}
              />
            </div>
          </div>
        </div>
      )}

      {/* Profile Modal - Redesigned */}
      {showProfileModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div 
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-md transition-opacity"
            onClick={() => setShowProfileModal(false)}
          ></div>
          
          <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col relative z-10 animate-in fade-in zoom-in duration-300">
            {/* Modal Header */}
            <div className="h-40 bg-gradient-to-r from-indigo-600 via-violet-600 to-pink-500 relative flex-shrink-0">
              <button
                onClick={() => setShowProfileModal(false)}
                className="absolute top-6 right-6 w-10 h-10 bg-white/20 hover:bg-white/30 backdrop-blur-md rounded-full flex items-center justify-center text-white transition-all z-20"
              >
                ✕
              </button>
              
              <div className="absolute -bottom-12 left-10 flex items-end gap-6">
                <div className="w-28 h-28 rounded-3xl bg-white p-1.5 shadow-xl">
                  <div className="w-full h-full rounded-2xl bg-gradient-to-tr from-pink-500 to-rose-500 flex items-center justify-center text-white text-4xl font-black overflow-hidden">
                    {profile.avatar_url ? (
                      <img src={profile.avatar_url} alt="" className="w-full h-full object-cover" />
                    ) : (
                      profile.full_name.charAt(0).toUpperCase()
                    )}
                  </div>
                </div>
                <div className="mb-2">
                  <h2 className="text-3xl font-black text-white drop-shadow-sm tracking-tight">{profile.full_name}</h2>
                  <p className="text-white/80 font-bold uppercase tracking-widest text-[10px]">@{profile.role}</p>
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-10 pt-20 custom-scrollbar">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                {/* Personal Section */}
                <section className="space-y-6">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-8 h-8 bg-indigo-50 text-indigo-600 rounded-lg flex items-center justify-center">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                    </div>
                    <h3 className="font-bold text-slate-900">Personal Info</h3>
                  </div>
                  
                  <div className="space-y-4 ml-2">
                    <InfoField label="Email Address" value={profile.email} />
                    <InfoField label="Phone Number" value={profile.phone || 'Not provided'} />
                    <InfoField label="Member Since" value={new Date(profile.created_at).toLocaleDateString(undefined, { dateStyle: 'long' })} />
                  </div>
                </section>

                {/* Business Section */}
                <section className="space-y-6">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-8 h-8 bg-emerald-50 text-emerald-600 rounded-lg flex items-center justify-center">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                      </svg>
                    </div>
                    <h3 className="font-bold text-slate-900">Business Details</h3>
                  </div>
                  
                  <div className="space-y-4 ml-2">
                    <InfoField label="Business Name" value={sellerProfile.business_name} />
                    <InfoField label="GST Number" value={sellerProfile.gst_number || 'Not provided'} />
                    <InfoField label="Location" value={`${sellerProfile.city}, ${sellerProfile.state}`} />
                  </div>
                </section>

                {/* Description - Full Width */}
                <section className="md:col-span-2 bg-slate-50 rounded-2xl p-6">
                  <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3">About Business</h4>
                  <p className="text-sm text-slate-600 leading-relaxed italic">
                    {sellerProfile.business_description || 'No description provided yet. Tell customers about what makes your business unique.'}
                  </p>
                </section>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-8 border-t border-slate-100 flex items-center justify-between flex-shrink-0 bg-white">
              <div className="flex gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Verified Seller Account</span>
              </div>
              <div className="flex gap-4">
                <button
                  onClick={() => setShowProfileModal(false)}
                  className="px-6 py-2.5 text-slate-500 font-bold text-sm hover:text-slate-900 transition-colors"
                >
                  Close
                </button>
                <button
                  className="px-8 py-2.5 bg-indigo-600 text-white font-bold text-sm rounded-xl hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all active:scale-95"
                >
                  Edit Profile
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #e2e8f0;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #cbd5e1;
        }
        @keyframes loading {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }
      `}</style>
    </div>
  )
}

function InfoField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{label}</p>
      <p className="text-sm font-bold text-slate-700">{value}</p>
    </div>
  )
}

