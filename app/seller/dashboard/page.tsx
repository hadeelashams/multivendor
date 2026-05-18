'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { getCurrentSeller, logoutSeller } from '@/lib/supabase/auth'
import { getSellerProducts } from '@/lib/supabase/products'
import ProductForm from '@/components/seller/ProductForm'
import { getSellerOrders } from '@/lib/supabase/orders'
import { updateOrderStatusServer, updateSellerOrderItemsStatusServer } from '@/lib/supabase/actions'
import { getSellerProductReviews } from '@/lib/supabase/reviews'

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
  const [orderSearchQuery, setOrderSearchQuery] = useState('')
  const [orderStatusFilter, setOrderStatusFilter] = useState('all')
  const [orderSortBy, setOrderSortBy] = useState('newest')
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null)
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null)
  const [copiedText, setCopiedText] = useState<string | null>(null)
  
  // Reviews State
  const [sellerReviews, setSellerReviews] = useState<any[]>([])
  const [reviewsLoading, setReviewsLoading] = useState(false)
  const [reviewSearchQuery, setReviewSearchQuery] = useState('')
  const [reviewRatingFilter, setReviewRatingFilter] = useState('all')
  const [reviewSortBy, setReviewSortBy] = useState('newest')

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text)
    setCopiedText(text)
    setTimeout(() => setCopiedText(null), 2000)
  }

  const formatRelativeDate = (dateString: string) => {
    try {
      const date = new Date(dateString)
      const now = new Date()
      const diffMs = now.getTime() - date.getTime()
      const diffMins = Math.floor(diffMs / 60000)
      const diffHours = Math.floor(diffMins / 60)
      const diffDays = Math.floor(diffHours / 24)

      if (diffMins < 1) return 'Just now'
      if (diffMins < 60) return `${diffMins}m ago`
      if (diffHours < 24) return `${diffHours}h ago`
      if (diffDays === 1) return 'Yesterday'
      if (diffDays < 7) return `${diffDays} days ago`
      
      return date.toLocaleDateString(undefined, { dateStyle: 'medium' })
    } catch (e) {
      return dateString
    }
  }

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

  const loadSellerReviews = useCallback(async () => {
    if (!seller?.profile?.id) return
    setReviewsLoading(true)
    const result = await getSellerProductReviews(seller.profile.id)
    if (result.success) {
      setSellerReviews(result.reviews)
    }
    setReviewsLoading(false)
  }, [seller])
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search)
      const tabParam = params.get('tab')
      if (tabParam === 'orders') {
        setActiveTab('Orders')
      } else if (tabParam === 'dashboard') {
        setActiveTab('Dashboard')
      } else if (tabParam === 'reviews') {
        setActiveTab('Reviews')
      }
    }
  }, [])

  useEffect(() => {
    if (seller?.profile?.id) {
      loadSellerOrders()
      loadSellerReviews()
    }
  }, [seller, loadSellerOrders, loadSellerReviews])

  const handleUpdateStatus = async (orderId: string, newStatus: string) => {
    setUpdatingOrderId(orderId)
    try {
      // Use the new item-level status update to only update this seller's items
      const result = await updateSellerOrderItemsStatusServer(orderId, newStatus)
      if (result.success) {
        console.log('✅ Status updated for seller items:', result.updatedItems)
        await loadSellerOrders()
      } else {
        const errorMsg = result.error || 'Unknown error occurred'
        alert('Failed to update status: ' + errorMsg)
        console.error('Status update failed:', result)
      }
    } catch (err) {
      console.error('Error in status update:', err)
    } finally {
      setUpdatingOrderId(null)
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
    { id: 'Dashboard', icon: (props: any) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="9"></rect><rect x="14" y="3" width="7" height="5"></rect><rect x="14" y="12" width="7" height="9"></rect><rect x="3" y="16" width="7" height="5"></rect></svg>, label: 'Dashboard', href: '/seller/dashboard?tab=dashboard' },
    { id: 'Stores', icon: (props: any) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg>, label: 'Store Management', href: '#' },
    { id: 'Products', icon: (props: any) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path><polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline><line x1="12" y1="22.08" x2="12" y2="12"></line></svg>, label: 'Products', href: '/seller/products' },
    { id: 'Orders', icon: (props: any) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="21" r="1"></circle><circle cx="20" cy="21" r="1"></circle><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path></svg>, label: 'Orders', href: '/seller/dashboard?tab=orders' },
    { id: 'Reviews', icon: (props: any) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>, label: 'Product Reviews', href: '/seller/dashboard?tab=reviews' },
    { id: 'Customers', icon: (props: any) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>, label: 'Customers', href: '#' },
  ]

  const totalRevenue = sellerOrders.reduce((sum, order) => {
    const orderRevenue = order.items.reduce((itemSum: number, item: any) => itemSum + item.subtotal, 0)
    return sum + orderRevenue
  }, 0)

  const activeOrdersCount = sellerOrders.filter(o => o.status !== 'delivered' && o.status !== 'cancelled').length

  const averageSellerRating = sellerReviews.length > 0
    ? (sellerReviews.reduce((sum, r) => sum + r.rating, 0) / sellerReviews.length).toFixed(1)
    : 'N/A'

  const stats = [
    { 
      label: 'Total Revenue', 
      value: `₹${totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 
      change: totalRevenue > 0 ? 'Verified' : 'Stable', 
      icon: '💰', 
      color: 'bg-emerald-500',
      action: () => setActiveTab('Orders')
    },
    { 
      label: 'Active Orders', 
      value: activeOrdersCount.toString(), 
      change: activeOrdersCount > 0 ? 'Action Required' : 'Stable', 
      icon: '📦', 
      color: 'bg-blue-500',
      action: () => setActiveTab('Orders')
    },
    { 
      label: 'Total Products', 
      value: productCount.toString(), 
      change: productCount > 0 ? `+${productCount}` : 'Stable', 
      icon: '🏷️', 
      color: 'bg-amber-500',
      action: () => router.push('/seller/products')
    },
    { 
      label: 'Average Rating', 
      value: averageSellerRating, 
      change: sellerReviews.length > 0 ? `${sellerReviews.length} Reviews` : 'No reviews', 
      icon: '⭐', 
      color: 'bg-purple-500',
      action: () => setActiveTab('Reviews')
    },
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
                  onClick={typeof stat.action === 'function' ? stat.action : undefined}
                  className={`bg-white rounded-2xl p-6 border border-slate-100 hover:border-indigo-100 transition-all hover:shadow-xl hover:shadow-slate-200/50 group ${
                    typeof stat.action === 'function' ? 'cursor-pointer active:scale-95' : 'cursor-default'
                  }`}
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
                      <p className={`text-[10px] font-bold ${
                        stat.change.includes('+') || stat.change === 'Verified' 
                          ? 'text-emerald-500' 
                          : stat.change === 'Action Required' 
                            ? 'text-rose-500 font-extrabold animate-pulse' 
                            : 'text-slate-400'
                      }`}>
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

        {activeTab === 'Orders' && (() => {
          const totalOrdersCount = sellerOrders.length
          const pendingFulfillmentCount = sellerOrders.filter(o => o.status === 'pending' || o.status === 'processing').length
          const completedOrdersCount = sellerOrders.filter(o => o.status === 'delivered').length
          const cancelledOrdersCount = sellerOrders.filter(o => o.status === 'cancelled').length
          
          const totalRevenueValue = sellerOrders.reduce((sum, order) => {
            return sum + order.items.reduce((itemSum: number, item: any) => itemSum + item.subtotal, 0)
          }, 0)
          
          const avgOrderValue = totalOrdersCount > 0 ? totalRevenueValue / totalOrdersCount : 0

          // Search & Filter & Sort Logic
          const filteredOrders = sellerOrders.filter(order => {
            // Status Filter
            if (orderStatusFilter !== 'all' && order.status !== orderStatusFilter) {
              return false
            }
            
            // Search Filter
            if (orderSearchQuery.trim() !== '') {
              const query = orderSearchQuery.toLowerCase()
              const matchesOrderNumber = order.order_number?.toLowerCase().includes(query)
              const matchesCustomer = order.shipping_address?.full_name?.toLowerCase().includes(query)
              const matchesPhone = order.shipping_address?.phone?.toLowerCase().includes(query)
              const matchesCity = order.shipping_address?.city?.toLowerCase().includes(query)
              const matchesProducts = order.items.some((item: any) => item.product_name?.toLowerCase().includes(query))
              return matchesOrderNumber || matchesCustomer || matchesPhone || matchesCity || matchesProducts
            }
            
            return true
          }).sort((a, b) => {
            const valA = a.items.reduce((sum: number, item: any) => sum + item.subtotal, 0)
            const valB = b.items.reduce((sum: number, item: any) => sum + item.subtotal, 0)
            if (orderSortBy === 'newest') {
              return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
            } else if (orderSortBy === 'oldest') {
              return new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
            } else if (orderSortBy === 'amount_desc') {
              return valB - valA
            } else if (orderSortBy === 'amount_asc') {
              return valA - valB
            }
            return 0
          })

          const getStatusStyles = (status: string) => {
            switch(status) {
              case 'pending': 
                return {
                  bg: 'bg-amber-50 text-amber-700 border-amber-200',
                  dot: 'bg-amber-500',
                  label: 'Pending',
                  icon: '🕐'
                }
              case 'processing': 
                return {
                  bg: 'bg-indigo-50 text-indigo-700 border-indigo-200',
                  dot: 'bg-indigo-500',
                  label: 'Processing',
                  icon: '⚙️'
                }
              case 'shipped': 
                return {
                  bg: 'bg-purple-50 text-purple-700 border-purple-200',
                  dot: 'bg-purple-500',
                  label: 'Shipped',
                  icon: '📦'
                }
              case 'delivered': 
                return {
                  bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
                  dot: 'bg-emerald-500',
                  label: 'Delivered',
                  icon: '✅'
                }
              case 'cancelled': 
                return {
                  bg: 'bg-slate-100 text-slate-600 border-slate-200',
                  dot: 'bg-slate-400',
                  label: 'Cancelled',
                  icon: '❌'
                }
              default:
                return {
                  bg: 'bg-slate-50 text-slate-700 border-slate-200',
                  dot: 'bg-slate-500',
                  label: status,
                  icon: '📄'
                }
            }
          }

          return (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
              {/* Order Stats Overview Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm relative overflow-hidden group hover:shadow-md transition-all">
                  <div className="absolute right-0 top-0 w-24 h-24 bg-gradient-to-bl from-indigo-500/5 to-transparent rounded-bl-[100px]" />
                  <p className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">Total Order Value</p>
                  <p className="text-2xl font-black text-slate-900 tracking-tight">₹{totalRevenueValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
                  <div className="mt-4 flex items-center gap-2">
                    <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">All time</span>
                    <span className="text-[10px] text-slate-400 font-medium">from {totalOrdersCount} orders</span>
                  </div>
                </div>

                <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm relative overflow-hidden group hover:shadow-md transition-all">
                  <div className="absolute right-0 top-0 w-24 h-24 bg-gradient-to-bl from-amber-500/5 to-transparent rounded-bl-[100px]" />
                  <p className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">Needs Fulfillment</p>
                  <p className="text-2xl font-black text-amber-600 tracking-tight">{pendingFulfillmentCount}</p>
                  <div className="mt-4 flex items-center gap-2">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${pendingFulfillmentCount > 0 ? 'bg-amber-100 text-amber-800 animate-pulse' : 'bg-slate-100 text-slate-600'}`}>
                      {pendingFulfillmentCount > 0 ? 'Action required' : 'All caught up'}
                    </span>
                  </div>
                </div>

                <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm relative overflow-hidden group hover:shadow-md transition-all">
                  <div className="absolute right-0 top-0 w-24 h-24 bg-gradient-to-bl from-emerald-500/5 to-transparent rounded-bl-[100px]" />
                  <p className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">Completed Orders</p>
                  <p className="text-2xl font-black text-emerald-600 tracking-tight">{completedOrdersCount}</p>
                  <div className="mt-4 flex items-center gap-2">
                    <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">Delivered</span>
                    <span className="text-[10px] text-slate-400 font-medium">Success rate 100%</span>
                  </div>
                </div>

                <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm relative overflow-hidden group hover:shadow-md transition-all">
                  <div className="absolute right-0 top-0 w-24 h-24 bg-gradient-to-bl from-violet-500/5 to-transparent rounded-bl-[100px]" />
                  <p className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">Avg Order Value</p>
                  <p className="text-2xl font-black text-slate-900 tracking-tight">₹{avgOrderValue.toLocaleString(undefined, { maximumFractionDigits: 2 })}</p>
                  <div className="mt-4 flex items-center gap-2">
                    <span className="text-[10px] font-bold text-violet-600 bg-violet-50 px-2 py-0.5 rounded-full">Average ticket</span>
                  </div>
                </div>
              </div>

              {/* Main Panel */}
              <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden p-6 md:p-8">
                {/* Panel Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-slate-100 mb-6">
                  <div>
                    <h3 className="text-xl font-bold text-slate-900">Orders Management</h3>
                    <p className="text-sm text-slate-400 mt-0.5">Filter, search, track, and update your customers' orders</p>
                  </div>
                  
                  <div className="flex flex-wrap items-center gap-3">
                    <button 
                      onClick={loadSellerOrders} 
                      disabled={ordersLoading}
                      className="px-4 py-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-xl font-bold text-xs transition-all flex items-center gap-2 disabled:opacity-55 active:scale-95"
                    >
                      {ordersLoading ? (
                        <span className="w-3.5 h-3.5 border-2 border-slate-500 border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 4v5h.582m15.356 2A8.001 8.001 0 1121.21 7.89H18" />
                        </svg>
                      )}
                      Sync Orders
                    </button>
                  </div>
                </div>

                {/* Filter Pills Tabs */}
                <div className="flex flex-wrap gap-2 mb-6 pb-4 border-b border-slate-100">
                  {[
                    { id: 'all', label: 'All Orders', count: totalOrdersCount, color: 'text-indigo-600 bg-indigo-50 border-indigo-100' },
                    { id: 'pending', label: 'Pending', count: sellerOrders.filter(o => o.status === 'pending').length, color: 'text-amber-700 bg-amber-50 border-amber-100' },
                    { id: 'processing', label: 'Processing', count: sellerOrders.filter(o => o.status === 'processing').length, color: 'text-indigo-700 bg-indigo-50 border-indigo-100' },
                    { id: 'shipped', label: 'Shipped', count: sellerOrders.filter(o => o.status === 'shipped').length, color: 'text-purple-700 bg-purple-50 border-purple-100' },
                    { id: 'delivered', label: 'Delivered', count: sellerOrders.filter(o => o.status === 'delivered').length, color: 'text-emerald-700 bg-emerald-50 border-emerald-100' },
                    { id: 'cancelled', label: 'Cancelled', count: sellerOrders.filter(o => o.status === 'cancelled').length, color: 'text-slate-600 bg-slate-100 border-slate-200' }
                  ].map(tab => (
                    <button
                      key={tab.id}
                      onClick={() => {
                        setOrderStatusFilter(tab.id)
                        setExpandedOrderId(null)
                      }}
                      className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all duration-200 flex items-center gap-2 ${
                        orderStatusFilter === tab.id
                          ? 'bg-slate-900 border-slate-900 text-white shadow-md shadow-slate-900/10 scale-[1.02]'
                          : 'bg-white border-slate-200 text-slate-500 hover:text-slate-950 hover:bg-slate-50'
                      }`}
                    >
                      {tab.label}
                      <span className={`inline-flex items-center justify-center px-2 py-0.5 rounded-full text-[10px] font-black leading-none ${
                        orderStatusFilter === tab.id 
                          ? 'bg-white/20 text-white' 
                          : 'bg-slate-100 text-slate-600'
                      }`}>
                        {tab.count}
                      </span>
                    </button>
                  ))}
                </div>

                {/* Toolbar: Search and Sort */}
                <div className="flex flex-col sm:flex-row gap-4 mb-8">
                  {/* Search Input */}
                  <div className="flex-1 relative flex items-center">
                    <svg className="absolute left-4 w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                    <input
                      type="text"
                      value={orderSearchQuery}
                      onChange={(e) => setOrderSearchQuery(e.target.value)}
                      placeholder="Search by Order #, customer name, phone, city or items..."
                      className="w-full pl-11 pr-4 py-3 bg-slate-50 hover:bg-slate-100/50 border border-slate-200 rounded-2xl text-sm placeholder:text-slate-400 text-slate-800 outline-none focus:bg-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all font-medium"
                    />
                    {orderSearchQuery && (
                      <button
                        onClick={() => setOrderSearchQuery('')}
                        className="absolute right-4 w-6 h-6 rounded-full bg-slate-200 hover:bg-slate-300 flex items-center justify-center text-xs text-slate-600 transition-colors"
                      >
                        ✕
                      </button>
                    )}
                  </div>

                  {/* Sorting Select */}
                  <div className="w-full sm:w-56 flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-400 whitespace-nowrap uppercase tracking-wider">Sort By:</span>
                    <select
                      value={orderSortBy}
                      onChange={(e) => setOrderSortBy(e.target.value)}
                      className="w-full px-4 py-3 bg-white border border-slate-200 rounded-2xl text-xs font-bold text-slate-700 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 cursor-pointer transition-all hover:bg-slate-50"
                    >
                      <option value="newest">🕒 Newest Placed</option>
                      <option value="oldest">🗓️ Oldest Placed</option>
                      <option value="amount_desc">💰 Amount: High to Low</option>
                      <option value="amount_asc">💸 Amount: Low to High</option>
                    </select>
                  </div>
                </div>

                {/* Result Count */}
                {orderSearchQuery || orderStatusFilter !== 'all' || orderSortBy !== 'newest' ? (
                  <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-xl flex items-center justify-between">
                    <p className="text-xs font-semibold text-blue-700">
                      Found {filteredOrders.length} order{filteredOrders.length !== 1 ? 's' : ''} 
                    </p>
                    {(orderSearchQuery || orderStatusFilter !== 'all') && (
                      <button 
                        onClick={() => {
                          setOrderSearchQuery('')
                          setOrderStatusFilter('all')
                          setOrderSortBy('newest')
                        }}
                        className="text-xs font-semibold text-blue-700 underline hover:no-underline"
                      >
                        Clear all filters
                      </button>
                    )}
                  </div>
                ) : null}

                {/* Orders Content Area */}
                {ordersLoading ? (
                  <div className="py-20 flex flex-col justify-center items-center">
                    <div className="w-12 h-12 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin mb-4" />
                    <p className="text-sm text-slate-400 font-bold uppercase tracking-wider animate-pulse">Retrieving order database...</p>
                  </div>
                ) : filteredOrders.length === 0 ? (
                  <div className="py-16 text-center border-2 border-dashed border-slate-100 rounded-[2rem] p-10 bg-slate-50/50">
                    <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-400">
                      <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                      </svg>
                    </div>
                    <h4 className="font-bold text-slate-800 text-lg">No Matching Orders</h4>
                    <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                      {orderSearchQuery || orderStatusFilter !== 'all' 
                        ? "We couldn't find any orders matching your search filters. Try resetting them."
                        : "Your store hasn't received any orders yet. As soon as a customer purchases your items, they'll show up here!"}
                    </p>
                    {(orderSearchQuery || orderStatusFilter !== 'all') && (
                      <button
                        onClick={() => {
                          setOrderStatusFilter('all')
                          setOrderSearchQuery('')
                        }}
                        className="mt-6 px-5 py-2.5 bg-indigo-600 text-white font-bold text-xs rounded-xl hover:bg-indigo-700 shadow-md shadow-indigo-200 transition-all active:scale-95"
                      >
                        Reset Search Filters
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-6">
                    {filteredOrders.map(order => {
                      const isExpanded = expandedOrderId === order.id
                      const statusInfo = getStatusStyles(order.status)
                      const isUpdating = updatingOrderId === order.id
                      const orderTotal = order.items.reduce((sum: number, item: any) => sum + item.subtotal, 0)
                      const orderQty = order.items.reduce((sum: number, item: any) => sum + item.quantity, 0)
                      
                      // Next sequential action button logic
                      let nextAction: { label: string; status: string; color: string; icon: string } | null = null
                      if (order.status === 'pending') {
                        nextAction = { label: 'Process Order', status: 'processing', color: 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-100', icon: '⚙️' }
                      } else if (order.status === 'processing') {
                        nextAction = { label: 'Dispatch Order', status: 'shipped', color: 'bg-purple-600 hover:bg-purple-700 text-white shadow-purple-100', icon: '📦' }
                      } else if (order.status === 'shipped') {
                        nextAction = { label: 'Mark Delivered', status: 'delivered', color: 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-100', icon: '✅' }
                      }

                      return (
                        <div 
                          key={order.id} 
                          className={`border rounded-2xl overflow-hidden transition-all duration-300 relative ${
                            isExpanded 
                              ? 'border-indigo-200 shadow-lg shadow-indigo-100/50 bg-white ring-1 ring-indigo-500/10' 
                              : 'border-slate-100 shadow-sm hover:border-slate-300 hover:shadow bg-white'
                          }`}
                        >
                          {/* Order Main Summary Card Area */}
                          <div 
                            className="p-6 cursor-pointer"
                            onClick={() => setExpandedOrderId(isExpanded ? null : order.id)}
                          >
                            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                              {/* Order Identifier & Date */}
                              <div className="flex items-start gap-4">
                                <div className="w-12 h-12 bg-slate-50 rounded-xl flex items-center justify-center flex-shrink-0 text-xl font-bold border border-slate-100 text-slate-600">
                                  📦
                                </div>
                                <div>
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="font-extrabold text-slate-900 tracking-tight text-base hover:text-indigo-600 transition-colors">
                                      {order.order_number}
                                    </span>
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation()
                                        handleCopy(order.order_number)
                                      }}
                                      className="p-1 rounded hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
                                      title="Copy Order Number"
                                    >
                                      {copiedText === order.order_number ? (
                                        <span className="text-[10px] text-emerald-500 font-extrabold flex items-center gap-0.5">
                                          ✓ Copied
                                        </span>
                                      ) : (
                                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
                                        </svg>
                                      )}
                                    </button>
                                  </div>
                                  <div className="flex items-center gap-2 mt-1">
                                    <span className="text-xs font-semibold text-slate-500">
                                      {formatRelativeDate(order.created_at)}
                                    </span>
                                    <span className="text-[10px] text-slate-300">•</span>
                                    <span className="text-xs text-slate-400 font-medium">
                                      {new Date(order.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              {/* Customer Profile Details */}
                              <div className="flex items-center gap-3 min-w-[200px]">
                                <div className="w-10 h-10 rounded-full bg-indigo-50 border border-indigo-100 flex items-center justify-center text-xs font-bold text-indigo-700 flex-shrink-0">
                                  {order.shipping_address?.full_name?.split(' ').map((n: string) => n[0]).join('').toUpperCase() || 'CU'}
                                </div>
                                <div className="min-w-0">
                                  <p className="text-sm font-bold text-slate-800 truncate">{order.shipping_address?.full_name || 'Anonymous Customer'}</p>
                                  <p className="text-xs text-slate-400 truncate mt-0.5">🏠 {order.shipping_address?.city}, {order.shipping_address?.state}</p>
                                </div>
                              </div>

                              {/* Overlapping Product Images & Item Summary */}
                              <div className="flex items-center gap-3">
                                <div className="flex -space-x-3 overflow-hidden flex-shrink-0">
                                  {order.items.slice(0, 3).map((item: any, idx: number) => (
                                    <div 
                                      key={item.id || idx} 
                                      className="inline-block h-9 w-9 rounded-lg ring-2 ring-white overflow-hidden bg-slate-100 border border-slate-200"
                                    >
                                      {item.images && item.images.length > 0 ? (
                                        <img src={item.images[0]} alt="" className="h-full w-full object-cover" />
                                      ) : (
                                        <div className="h-full w-full flex items-center justify-center text-xs">📦</div>
                                      )}
                                    </div>
                                  ))}
                                  {order.items.length > 3 && (
                                    <div className="inline-block h-9 w-9 rounded-lg ring-2 ring-white bg-slate-800 flex items-center justify-center text-[10px] font-black text-white">
                                      +{order.items.length - 3}
                                    </div>
                                  )}
                                </div>
                                <div className="hidden sm:block">
                                  <p className="text-xs font-bold text-slate-700 truncate max-w-[150px]">
                                    {order.items[0]?.product_name}
                                  </p>
                                  <p className="text-[10px] text-slate-400 mt-0.5">
                                    {orderQty} {orderQty === 1 ? 'item' : 'items'} total
                                  </p>
                                </div>
                              </div>

                              {/* Price Block & Payment Method */}
                              <div className="text-left lg:text-right min-w-[120px]">
                                <p className="text-base font-extrabold text-slate-900 tracking-tight">₹{orderTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
                                <span className="inline-block text-[9px] font-black text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full uppercase tracking-wider mt-1">
                                  💳 {order.payment_method}
                                </span>
                              </div>

                              {/* Status Badge & Actions */}
                              <div className="flex items-center gap-3 justify-between lg:justify-end flex-wrap">
                                {/* Status badge */}
                                <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border ${statusInfo.bg}`}>
                                  <span className={`w-2 h-2 rounded-full ${statusInfo.dot} ${order.status === 'pending' || order.status === 'processing' ? 'animate-pulse' : ''}`} />
                                  {statusInfo.icon} {statusInfo.label}
                                </span>

                                {/* Next Step Button */}
                                {nextAction && !isExpanded && (
                                  <button
                                    onClick={async (e) => {
                                      e.stopPropagation()
                                      if (nextAction) {
                                        await handleUpdateStatus(order.id, nextAction.status)
                                      }
                                    }}
                                    disabled={isUpdating}
                                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all duration-200 flex items-center gap-1.5 shadow-sm active:scale-95 disabled:opacity-50 ${nextAction.color}`}
                                  >
                                    {isUpdating ? (
                                      <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                    ) : (
                                      <span>{nextAction.icon}</span>
                                    )}
                                    {nextAction.label}
                                  </button>
                                )}

                                {/* Expansion toggle caret */}
                                <button className="p-1 text-slate-400 hover:text-slate-700 hidden lg:block transition-transform duration-300">
                                  <svg 
                                    className={`w-5 h-5 transition-transform duration-300 ${isExpanded ? 'rotate-180 text-indigo-500' : ''}`} 
                                    fill="none" viewBox="0 0 24 24" stroke="currentColor"
                                  >
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
                                  </svg>
                                </button>
                              </div>
                            </div>
                          </div>

                          {/* Expandable Order Details Panel */}
                          {isExpanded && (
                            <div className="border-t border-slate-100 bg-slate-50/50 p-6 md:p-8 animate-in fade-in slide-in-from-top-2 duration-300">
                              {isUpdating && (
                                <div className="absolute inset-0 bg-white/60 backdrop-blur-[1px] z-10 flex items-center justify-center">
                                  <div className="flex flex-col items-center">
                                    <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mb-2" />
                                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider animate-pulse">Updating status...</p>
                                  </div>
                                </div>
                              )}

                              <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
                                {/* Col 1: Ordered Items details list */}
                                <div className="xl:col-span-2 space-y-4">
                                  <div className="flex items-center justify-between">
                                    <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">Ordered Inventory Items</h4>
                                    <span className="text-xs text-indigo-600 font-bold bg-indigo-50 px-2 py-0.5 rounded-full">{order.items.length} unique items</span>
                                  </div>
                                  
                                  <div className="space-y-3">
                                    {order.items.map((item: any) => (
                                      <div 
                                        key={item.id} 
                                        className="flex items-center gap-4 bg-white p-4 rounded-2xl border border-slate-100 hover:border-indigo-100 hover:shadow-sm transition-all"
                                      >
                                        {/* Product image */}
                                        <div className="w-16 h-16 rounded-xl overflow-hidden bg-slate-50 border border-slate-200 flex-shrink-0">
                                          {item.images && item.images.length > 0 ? (
                                            <img src={item.images[0]} alt={item.product_name} className="w-full h-full object-cover" />
                                          ) : (
                                            <div className="w-full h-full flex items-center justify-center text-xl">📦</div>
                                          )}
                                        </div>

                                        {/* Product info */}
                                        <div className="flex-1 min-w-0">
                                          <p className="text-sm font-bold text-slate-800 truncate">{item.product_name}</p>
                                          <div className="flex items-center gap-3 mt-1 flex-wrap text-xs text-slate-500">
                                            <p className="font-semibold text-slate-700">₹{item.product_price.toFixed(2)}</p>
                                            <span className="text-slate-300">•</span>
                                            <p>Quantity: <span className="font-bold text-slate-800">{item.quantity}</span></p>
                                          </div>
                                        </div>

                                        {/* Subtotal */}
                                        <div className="text-right">
                                          <p className="text-sm font-black text-slate-900">₹{item.subtotal.toFixed(2)}</p>
                                          <p className="text-[10px] text-slate-400 uppercase font-bold tracking-widest mt-0.5">Item Subtotal</p>
                                        </div>
                                      </div>
                                    ))}
                                  </div>

                                  {/* Price calculation list card */}
                                  <div className="bg-white p-6 rounded-2xl border border-slate-100 space-y-3">
                                    <div className="flex justify-between text-xs font-semibold text-slate-500">
                                      <span>Items Subtotal ({orderQty} qty)</span>
                                      <span>₹{orderTotal.toFixed(2)}</span>
                                    </div>
                                    <div className="flex justify-between text-xs font-semibold text-slate-500">
                                      <span>Shipping Fee</span>
                                      <span className="text-emerald-600 font-bold uppercase text-[10px] tracking-wide bg-emerald-50 px-2 py-0.5 rounded-full">Free shipping</span>
                                    </div>
                                    <div className="h-[1px] bg-slate-100 my-2" />
                                    <div className="flex justify-between items-baseline">
                                      <span className="text-sm font-bold text-slate-800">Total Settlement Value</span>
                                      <span className="text-lg font-black text-indigo-600">₹{orderTotal.toFixed(2)}</span>
                                    </div>
                                  </div>
                                </div>

                                {/* Col 2 & 3: Shipping & Interactive Actions */}
                                <div className="space-y-6">
                                  {/* Shipping address info card */}
                                  <div className="bg-white p-6 rounded-2xl border border-slate-100 space-y-4 font-medium">
                                    <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">Delivery Address</h4>
                                    
                                    <div className="space-y-3">
                                      <p className="font-bold text-slate-800 text-sm">{order.shipping_address?.full_name}</p>
                                      
                                      <div className="flex items-start gap-2 text-xs text-slate-600">
                                        <span className="mt-0.5">🏠</span>
                                        <p className="leading-relaxed">
                                          {order.shipping_address?.address_line_1}<br/>
                                          {order.shipping_address?.city}, {order.shipping_address?.state} - <span className="font-bold text-slate-800">{order.shipping_address?.postal_code}</span>
                                        </p>
                                      </div>

                                      <div className="flex items-center gap-2 text-xs text-slate-600">
                                        <span>📞</span>
                                        <a href={`tel:${order.shipping_address?.phone}`} className="font-semibold text-indigo-600 hover:underline">{order.shipping_address?.phone}</a>
                                      </div>
                                    </div>

                                    {/* Action Buttons for address */}
                                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                                      <button
                                        onClick={() => handleCopy(`${order.shipping_address?.full_name}\n${order.shipping_address?.address_line_1}\n${order.shipping_address?.city}, ${order.shipping_address?.state} - ${order.shipping_address?.postal_code}\nPh: ${order.shipping_address?.phone}`)}
                                        className="py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-[10px] font-black text-slate-600 tracking-wider uppercase transition-colors flex items-center justify-center gap-1 active:scale-95"
                                      >
                                        📋 Copy Details
                                      </button>
                                      <a
                                        href={`https://maps.google.com/?q=${encodeURIComponent(`${order.shipping_address?.address_line_1}, ${order.shipping_address?.city}, ${order.shipping_address?.state} - ${order.shipping_address?.postal_code}`)}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-[10px] font-black text-slate-600 tracking-wider uppercase transition-colors flex items-center justify-center gap-1 text-center active:scale-95"
                                      >
                                        📍 Locate on Map
                                      </a>
                                    </div>
                                  </div>

                                  {/* Update Order Status stepper & control */}
                                  <div className="bg-white p-6 rounded-2xl border border-slate-100 space-y-4">
                                    <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">Order Progress</h4>
                                    
                                    {/* Custom Visual Stepper Timeline */}
                                    <div className="relative pl-6 space-y-4 py-2 font-medium">
                                      <div className="absolute left-2.5 top-2.5 bottom-2.5 w-0.5 bg-slate-200" />
                                      
                                      {[
                                        { key: 'pending', label: 'Placed & Awaiting Action', desc: 'Order received', active: true },
                                        { key: 'processing', label: 'In Processing / Packaging', desc: 'Prepped for dispatch', active: ['processing', 'shipped', 'delivered'].includes(order.status) },
                                        { key: 'shipped', label: 'Dispatched & Shipping', desc: 'Handed over to carrier', active: ['shipped', 'delivered'].includes(order.status) },
                                        { key: 'delivered', label: 'Delivered Successfully', desc: 'Completed and closed', active: order.status === 'delivered' }
                                      ].map((step, stepIdx) => (
                                        <div key={step.key} className="relative flex gap-3 text-xs">
                                          {/* Circle dot marker */}
                                          <div className={`absolute -left-[20px] w-2.5 h-2.5 rounded-full border-2 transition-all ${
                                            step.active 
                                              ? 'bg-indigo-600 border-indigo-600 scale-110 shadow shadow-indigo-200' 
                                              : 'bg-white border-slate-300'
                                          }`} />
                                          <div>
                                            <p className={`font-bold ${step.active ? 'text-slate-800' : 'text-slate-400'}`}>
                                              {step.label}
                                            </p>
                                            <p className="text-[10px] text-slate-400 mt-0.5">{step.desc}</p>
                                          </div>
                                        </div>
                                      ))}
                                    </div>

                                    <div className="pt-4 border-t border-slate-100">
                                      <p className="text-[10px] text-slate-400 uppercase font-black tracking-widest mb-2">Change Order Status</p>
                                      
                                      <div className="grid grid-cols-1 gap-2">
                                        <select 
                                          value={order.status}
                                          onChange={(e) => handleUpdateStatus(order.id, e.target.value)}
                                          className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-bold text-slate-700 focus:outline-none focus:border-indigo-500 focus:bg-white cursor-pointer transition-all hover:bg-slate-100/50"
                                        >
                                          <option value="pending">🕐 Pending Action</option>
                                          <option value="processing">⚙️ Start Processing</option>
                                          <option value="shipped">📦 Dispatched / Shipped</option>
                                          <option value="delivered">✅ Delivered & Closed</option>
                                          <option value="cancelled">❌ Cancel / Reject Order</option>
                                        </select>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
          )
        })()}

            {activeTab === 'Reviews' && (
              <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                {/* Reviews Summary Stats */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm relative overflow-hidden group hover:shadow-md transition-all">
                    <div className="absolute right-0 top-0 w-24 h-24 bg-gradient-to-bl from-purple-500/5 to-transparent rounded-bl-[100px]" />
                    <p className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">Average Store Rating</p>
                    <p className="text-2xl font-black text-slate-900 tracking-tight">{averageSellerRating} / 5.0</p>
                    <div className="mt-4 flex items-center gap-2">
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map(i => (
                          <span key={i} className={`text-xs ${i <= Math.round(Number(averageSellerRating)) ? 'text-amber-400' : 'text-slate-200'}`}>★</span>
                        ))}
                      </div>
                      <span className="text-[10px] text-slate-400 font-medium">All products</span>
                    </div>
                  </div>

                  <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm relative overflow-hidden group hover:shadow-md transition-all">
                    <div className="absolute right-0 top-0 w-24 h-24 bg-gradient-to-bl from-indigo-500/5 to-transparent rounded-bl-[100px]" />
                    <p className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">Total Reviews</p>
                    <p className="text-2xl font-black text-indigo-600 tracking-tight">{sellerReviews.length}</p>
                    <div className="mt-4 flex items-center gap-2">
                      <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">All time</span>
                      <span className="text-[10px] text-slate-400 font-medium">customer ratings</span>
                    </div>
                  </div>

                  <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm relative overflow-hidden group hover:shadow-md transition-all">
                    <div className="absolute right-0 top-0 w-24 h-24 bg-gradient-to-bl from-emerald-500/5 to-transparent rounded-bl-[100px]" />
                    <p className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">5-Star Feedback</p>
                    <p className="text-2xl font-black text-emerald-600 tracking-tight">
                      {sellerReviews.filter(r => r.rating === 5).length}
                    </p>
                    <div className="mt-4 flex items-center gap-2">
                      <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                        {sellerReviews.length > 0 ? ((sellerReviews.filter(r => r.rating === 5).length / sellerReviews.length) * 100).toFixed(0) : 0}% Perfect
                      </span>
                    </div>
                  </div>

                  <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm relative overflow-hidden group hover:shadow-md transition-all">
                    <div className="absolute right-0 top-0 w-24 h-24 bg-gradient-to-bl from-rose-500/5 to-transparent rounded-bl-[100px]" />
                    <p className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">Negative Feedback</p>
                    <p className="text-2xl font-black text-rose-600 tracking-tight">
                      {sellerReviews.filter(r => r.rating <= 2).length}
                    </p>
                    <div className="mt-4 flex items-center gap-2">
                      <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full">1 & 2 star ratings</span>
                    </div>
                  </div>
                </div>

                {/* Reviews Content Area */}
                <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden p-6 md:p-8">
                  {/* Search & Filter Bar */}
                  <div className="pb-6 border-b border-slate-100 mb-6 space-y-4">
                    <div className="flex justify-between items-center">
                      <div>
                        <h3 className="text-xl font-bold text-slate-900">Customer Feedback</h3>
                        <p className="text-sm text-slate-400 mt-0.5">View and analyze ratings left on your listed items</p>
                      </div>
                      <button 
                        onClick={loadSellerReviews}
                        disabled={reviewsLoading}
                        className="px-4 py-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-xl font-bold text-xs transition-all flex items-center gap-2 active:scale-95 disabled:opacity-50"
                      >
                        {reviewsLoading ? (
                          <span className="w-3.5 h-3.5 border-2 border-slate-500 border-t-transparent rounded-full animate-spin" />
                        ) : (
                          '🔄 Sync Reviews'
                        )}
                      </button>
                    </div>

                    {/* Search & Filter Controls */}
                    <div className="flex flex-wrap gap-3">
                      {/* Search */}
                      <div className="flex-1 min-w-[200px] flex items-center bg-slate-100 px-4 py-2.5 rounded-xl border border-transparent focus-within:border-indigo-300 focus-within:bg-white transition-all group">
                        <svg className="w-4 h-4 text-slate-400 group-focus-within:text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                        <input 
                          type="text" 
                          placeholder="Search reviews..." 
                          value={reviewSearchQuery}
                          onChange={(e) => setReviewSearchQuery(e.target.value)}
                          className="bg-transparent border-none focus:ring-0 text-sm ml-2 flex-1 placeholder:text-slate-400 text-slate-700 outline-none" 
                        />
                        {reviewSearchQuery && (
                          <button
                            onClick={() => setReviewSearchQuery('')}
                            className="text-slate-400 hover:text-slate-600"
                          >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        )}
                      </div>

                      {/* Rating Filter */}
                      <select 
                        value={reviewRatingFilter}
                        onChange={(e) => setReviewRatingFilter(e.target.value)}
                        className="px-3 py-2.5 bg-slate-100 border border-transparent rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:border-indigo-300 cursor-pointer transition-all"
                      >
                        <option value="all">All Ratings</option>
                        <option value="5">5 Stars</option>
                        <option value="4">4 Stars</option>
                        <option value="3">3 Stars</option>
                        <option value="2">2 Stars</option>
                        <option value="1">1 Star</option>
                      </select>

                      {/* Sort By */}
                      <select 
                        value={reviewSortBy}
                        onChange={(e) => setReviewSortBy(e.target.value)}
                        className="px-3 py-2.5 bg-slate-100 border border-transparent rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:border-indigo-300 cursor-pointer transition-all"
                      >
                        <option value="newest">Newest</option>
                        <option value="oldest">Oldest</option>
                        <option value="highest">Highest Rated</option>
                        <option value="lowest">Lowest Rated</option>
                      </select>
                    </div>
                  </div>

                  {(() => {
                    const filteredReviews = sellerReviews
                      .filter(review => {
                        // Search filter
                        if (reviewSearchQuery.trim() !== '') {
                          const query = reviewSearchQuery.toLowerCase()
                          const matchesComment = review.comment?.toLowerCase().includes(query)
                          const matchesProduct = review.product_name?.toLowerCase().includes(query)
                          const matchesCustomer = review.customer_name?.toLowerCase().includes(query)
                          if (!matchesComment && !matchesProduct && !matchesCustomer) return false
                        }

                        // Rating filter
                        if (reviewRatingFilter !== 'all') {
                          if (review.rating !== parseInt(reviewRatingFilter)) return false
                        }

                        return true
                      })
                      .sort((a, b) => {
                        if (reviewSortBy === 'newest') {
                          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
                        } else if (reviewSortBy === 'oldest') {
                          return new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
                        } else if (reviewSortBy === 'highest') {
                          return b.rating - a.rating
                        } else if (reviewSortBy === 'lowest') {
                          return a.rating - b.rating
                        }
                        return 0
                      })

                    return (
                      <>
                        {/* Result Count */}
                        {reviewSearchQuery || reviewRatingFilter !== 'all' ? (
                          <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-xl">
                            <p className="text-xs font-semibold text-blue-700">
                              Found {filteredReviews.length} review{filteredReviews.length !== 1 ? 's' : ''} 
                              {(reviewSearchQuery || reviewRatingFilter !== 'all') && (
                                <button 
                                  onClick={() => {
                                    setReviewSearchQuery('')
                                    setReviewRatingFilter('all')
                                  }}
                                  className="ml-2 underline hover:no-underline"
                                >
                                  Clear filters
                                </button>
                              )}
                            </p>
                          </div>
                        ) : null}

                        {reviewsLoading ? (
                          <div className="py-20 flex flex-col justify-center items-center">
                            <div className="w-12 h-12 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin mb-4" />
                            <p className="text-sm text-slate-400 font-bold uppercase tracking-wider animate-pulse">Syncing feedback database...</p>
                          </div>
                        ) : sellerReviews.length === 0 ? (
                          <div className="py-16 text-center border-2 border-dashed border-slate-100 rounded-[2rem] p-10 bg-slate-50/50">
                            <span className="text-4xl block mb-4">💬</span>
                            <h4 className="font-bold text-slate-800 text-lg">No Product Reviews Yet</h4>
                            <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                              Your products haven't received any customer feedback yet. Once delivered orders are reviewed by your buyers, they will populate here!
                            </p>
                          </div>
                        ) : filteredReviews.length === 0 ? (
                          <div className="py-16 text-center border-2 border-dashed border-slate-100 rounded-[2rem] p-10 bg-slate-50/50">
                            <span className="text-4xl block mb-4">🔍</span>
                            <h4 className="font-bold text-slate-800 text-lg">No Reviews Match Your Filters</h4>
                            <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                              Try adjusting your search terms or filters to find reviews.
                            </p>
                          </div>
                        ) : (
                          <div className="space-y-6">
                            {filteredReviews.map((review) => (
                        <div key={review.id} className="border border-slate-100 p-6 rounded-2xl bg-slate-50/20 hover:border-slate-300 transition-all flex flex-col md:flex-row gap-6 justify-between items-start">
                          <div className="space-y-3 flex-1">
                            {/* Product Label */}
                            <span className="inline-block text-[10px] font-black text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-full uppercase tracking-wider">
                              📦 {review.product_name}
                            </span>
                            
                            {/* Comment */}
                            <p className="text-sm text-slate-700 font-medium pl-1 leading-relaxed">
                              "{review.comment}"
                            </p>
                            
                            {/* Customer Profile */}
                            <div className="flex items-center gap-2 pt-1">
                              <div className="w-6 h-6 rounded-full bg-slate-200 border border-slate-300 flex items-center justify-center text-[10px] font-bold text-slate-600">
                                {review.profiles?.full_name?.charAt(0).toUpperCase() || 'CU'}
                              </div>
                              <span className="text-xs font-bold text-slate-500">
                                {review.profiles?.full_name || 'Verified Customer'}
                              </span>
                              <span className="text-[10px] text-slate-300">•</span>
                              <span className="text-[10px] font-bold text-slate-400">
                                {new Date(review.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                              </span>
                            </div>
                          </div>

                          {/* Star Rating Info */}
                          <div className="flex items-center gap-0.5 bg-white border border-slate-100 px-3 py-1.5 rounded-xl shadow-sm flex-shrink-0">
                            {[1, 2, 3, 4, 5].map(i => (
                              <span key={i} className={`text-sm ${i <= review.rating ? 'text-amber-400' : 'text-slate-200'}`}>★</span>
                            ))}
                          </div>
                        </div>
                            ))}
                          </div>
                        )}
                      </>
                    )
                  })()} 
                </div>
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

