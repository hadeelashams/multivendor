'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { getCurrentSeller, logoutSeller } from '@/lib/supabase/auth'
import { getSellerProducts, deleteProduct } from '@/lib/supabase/products'
import ProductForm from '@/components/seller/ProductForm'
import EditProductForm from '@/components/seller/EditProductForm'
import ProductImageGallery from '@/components/seller/ProductImageGallery'

/**
 * Seller Products Page
 * A premium interface for managing inventory.
 */
export default function SellerProductsPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [seller, setSeller] = useState<any>(null)
  const [products, setProducts] = useState<any[]>([])
  const [loggingOut, setLoggingOut] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [showProfileModal, setShowProfileModal] = useState(false)
  const [showAddProductModal, setShowAddProductModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingProduct, setEditingProduct] = useState<any>(null)
  const [activeTab, setActiveTab] = useState('Products')
  const [searchTerm, setSearchTerm] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [stockFilter, setStockFilter] = useState('all')
  const [sortBy, setSortBy] = useState('newest')

  const loadData = useCallback(async () => {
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

        const productsResult = await getSellerProducts(result.profile.id)
        if (productsResult.success && productsResult.products) {
          setProducts(productsResult.products)
        }
      } else {
        router.push('/seller/login')
      }
    } catch (err) {
      if (isMounted) console.error('Error loading data:', err)
    } finally {
      if (isMounted) setLoading(false)
    }
    return () => { isMounted = false }
  }, [router])

  useEffect(() => {
    const cleanup = loadData()
    return () => {
      // @ts-ignore
      if (cleanup && typeof cleanup === 'function') cleanup()
    }
  }, [loadData])

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this product?')) return
    
    try {
      const result = await deleteProduct(id)
      if (result.success) {
        loadData()
      } else {
        alert(result.error || 'Failed to delete product')
      }
    } catch (err) {
      console.error('Delete error:', err)
    }
  }

  const handleEdit = (product: any) => {
    setEditingProduct(product)
    setShowEditModal(true)
  }

  const handleEditSuccess = () => {
    setShowEditModal(false)
    setEditingProduct(null)
    loadData() // Refresh the products list
  }

  const handleLogout = async () => {
    if (loggingOut) return
    setLoggingOut(true)
    try {
      const result = await logoutSeller()
      if (result.success) {
        router.push('/seller/login')
      } else {
        setLoggingOut(false)
      }
    } catch (err) {
      console.error('Logout error:', err)
      setLoggingOut(false)
    }
  }

  const filteredProducts = products
    .filter(p => {
      const matchesSearch = 
        p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.category.toLowerCase().includes(searchTerm.toLowerCase())
      
      const matchesCategory = categoryFilter === 'all' || p.category === categoryFilter
      
      const matchesStock = 
        stockFilter === 'all' ||
        (stockFilter === 'in-stock' && p.stock > 0) ||
        (stockFilter === 'low-stock' && p.stock > 0 && p.stock <= 10) ||
        (stockFilter === 'out-of-stock' && p.stock === 0)
      
      return matchesSearch && matchesCategory && matchesStock
    })
    .sort((a, b) => {
      switch(sortBy) {
        case 'newest':
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        case 'oldest':
          return new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
        case 'price-high':
          return b.price - a.price
        case 'price-low':
          return a.price - b.price
        case 'stock-high':
          return b.stock - a.stock
        case 'stock-low':
          return a.stock - b.stock
        case 'name-asc':
          return a.name.localeCompare(b.name)
        case 'name-desc':
          return b.name.localeCompare(a.name)
        default:
          return 0
      }
    })

  const categories = ['all', ...new Set(products.map(p => p.category))]

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center">
          <div className="relative w-16 h-16">
            <div className="absolute inset-0 border-4 border-indigo-100 rounded-full"></div>
            <div className="absolute inset-0 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
          </div>
          <p className="mt-6 text-slate-500 font-medium">Syncing your inventory...</p>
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
    { id: 'Customers', icon: (props: any) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>, label: 'Customers', href: '#' },
  ]

  return (
    <div className="flex h-screen bg-[#f8fafc] text-slate-900 font-sans">
      {/* Sidebar */}
      <aside
        className={`${
          sidebarOpen ? 'w-72' : 'w-24'
        } bg-white border-r border-slate-200 transition-all duration-500 ease-in-out flex flex-col z-50 fixed lg:relative h-full`}
      >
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
                  Seller Portal
                </span>
              </div>
            )}
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto py-6 px-4 space-y-1 custom-scrollbar">
          {navigationItems.map((item) => (
            <Link
              key={item.id}
              href={item.href}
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
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">Products Management</h1>
          </div>

          <div className="flex items-center gap-3 flex-1 max-w-2xl">
            {/* Search & Filters */}
            <div className="flex-1 flex items-center gap-2">
              {/* Search Input */}
              <div className="hidden md:flex flex-1 items-center bg-slate-100 px-4 py-2.5 rounded-xl border border-transparent focus-within:border-indigo-300 focus-within:bg-white transition-all group">
                <svg className="w-4 h-4 text-slate-400 group-focus-within:text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <input 
                  type="text" 
                  placeholder="Search products, category..." 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="bg-transparent border-none focus:ring-0 text-sm ml-2 flex-1 placeholder:text-slate-400 text-slate-700 outline-none" 
                />
                {searchTerm && (
                  <button
                    onClick={() => setSearchTerm('')}
                    className="text-slate-400 hover:text-slate-600"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}
              </div>

              {/* Category Filter */}
              <select 
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="hidden sm:block px-3 py-2.5 bg-slate-100 border border-transparent rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:border-indigo-300 cursor-pointer transition-all"
              >
                <option value="all">All Categories</option>
                {categories.filter(c => c !== 'all').map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>

              {/* Stock Filter */}
              <select 
                value={stockFilter}
                onChange={(e) => setStockFilter(e.target.value)}
                className="hidden sm:block px-3 py-2.5 bg-slate-100 border border-transparent rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:border-indigo-300 cursor-pointer transition-all"
              >
                <option value="all">All Stock</option>
                <option value="in-stock">In Stock</option>
                <option value="low-stock">Low Stock</option>
                <option value="out-of-stock">Out of Stock</option>
              </select>

              {/* Sort By */}
              <select 
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="hidden sm:block px-3 py-2.5 bg-slate-100 border border-transparent rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:border-indigo-300 cursor-pointer transition-all"
              >
                <option value="newest">Newest</option>
                <option value="oldest">Oldest</option>
                <option value="name-asc">Name (A-Z)</option>
                <option value="name-desc">Name (Z-A)</option>
                <option value="price-high">Price (High)</option>
                <option value="price-low">Price (Low)</option>
                <option value="stock-high">Stock (High)</option>
                <option value="stock-low">Stock (Low)</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-4 ml-auto">

            {/* Profile */}
            <div className="flex items-center gap-3">
              <div className="hidden md:block text-right">
                <p className="text-sm font-bold text-slate-900 leading-none mb-1">{profile.full_name}</p>
                <p className="text-[10px] font-bold text-indigo-500 uppercase tracking-tighter">{sellerProfile.business_name}</p>
              </div>
              <button
                onClick={() => setShowProfileModal(true)}
                className="w-10 h-10 rounded-xl bg-gradient-to-tr from-pink-500 to-rose-500 flex items-center justify-center text-white font-black shadow-md hover:shadow-lg transition-all"
              >
                {profile.avatar_url ? (
                  <img src={profile.avatar_url} alt="" className="w-full h-full object-cover rounded-xl" />
                ) : (
                  profile.full_name.charAt(0).toUpperCase()
                )}
              </button>
              <button
                onClick={handleLogout}
                disabled={loggingOut}
                className="p-2 text-slate-400 hover:text-red-500 transition-colors"
                title="Sign Out"
              >
                <svg className={`w-5 h-5 ${loggingOut ? 'animate-pulse' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
              </button>
            </div>
          </div>
        </header>

        {/* Main Area */}
        <main className="flex-1 overflow-y-auto p-8 lg:p-10 custom-scrollbar">
          <div className="max-w-7xl mx-auto">
            {/* Action Bar */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
              <div>
                <h2 className="text-3xl font-black text-slate-900 tracking-tight">Your Inventory</h2>
                <p className="text-slate-500 font-medium mt-1">Manage, update, and track your store products</p>
              </div>
              <button
                onClick={() => setShowAddProductModal(true)}
                className="px-8 py-3.5 bg-indigo-600 text-white font-black rounded-2xl hover:bg-indigo-700 shadow-xl shadow-indigo-200 transition-all active:scale-95 flex items-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 4v16m8-8H4" />
                </svg>
                Add New Product
              </button>
            </div>

            {/* Products Grid */}
            {filteredProducts.length > 0 ? (
              <>
                {/* Result Count */}
                {searchTerm || categoryFilter !== 'all' || stockFilter !== 'all' || sortBy !== 'newest' ? (
                  <div className="mb-6 p-3 bg-blue-50 border border-blue-200 rounded-xl flex items-center justify-between">
                    <p className="text-xs font-semibold text-blue-700">
                      Found {filteredProducts.length} product{filteredProducts.length !== 1 ? 's' : ''} 
                    </p>
                    {(searchTerm || categoryFilter !== 'all' || stockFilter !== 'all') && (
                      <button 
                        onClick={() => {
                          setSearchTerm('')
                          setCategoryFilter('all')
                          setStockFilter('all')
                          setSortBy('newest')
                        }}
                        className="text-xs font-semibold text-blue-700 underline hover:no-underline"
                      >
                        Clear all filters
                      </button>
                    )}
                  </div>
                ) : null}

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
                {filteredProducts.map((product) => (
                  <div
                    key={product.id}
                    className="bg-white rounded-[2.5rem] p-4 border border-slate-100 hover:border-indigo-100 transition-all hover:shadow-2xl hover:shadow-slate-200/60 group"
                  >
                    <div className="aspect-[4/3] w-full bg-slate-50 rounded-[2rem] overflow-hidden relative mb-6">
                      <ProductImageGallery 
                        productId={product.id}
                        primaryImage={product.image_url}
                        className="w-full h-full group-hover:scale-110 transition-transform duration-700"
                      />
                      <div className="absolute top-4 right-4 px-3 py-1.5 bg-white/80 backdrop-blur-md rounded-full text-[10px] font-black text-indigo-600 uppercase tracking-widest border border-white/50 shadow-sm">
                        {product.category}
                      </div>
                    </div>

                    <div className="px-4 pb-4">
                      <div className="flex justify-between items-start mb-2">
                        <h3 className="font-black text-xl text-slate-900 tracking-tight line-clamp-1">{product.name}</h3>
                        <span className="text-2xl font-black text-indigo-600">₹{product.price.toFixed(2)}</span>
                      </div>
                      <p className="text-slate-500 text-sm font-medium line-clamp-2 mb-6 h-10">{product.description}</p>
                      
                      <div className="flex items-center justify-between pt-6 border-t border-slate-50">
                        <div className="flex flex-col">
                          <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Stock Level</span>
                          <span className={`text-sm font-bold ${product.stock < 10 ? 'text-rose-500' : 'text-slate-700'}`}>
                            {product.stock} units
                          </span>
                        </div>
                        <div className="flex gap-2">
                          <button 
                            onClick={() => handleEdit(product)}
                            className="w-10 h-10 rounded-xl bg-slate-50 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 transition-all flex items-center justify-center"
                            title="Edit product"
                          >
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                            </svg>
                          </button>
                          <button 
                            onClick={() => handleDelete(product.id)}
                            className="w-10 h-10 rounded-xl bg-slate-50 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-all flex items-center justify-center"
                          >
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              </>
            ) : (
              <div className="bg-white rounded-[3rem] p-20 text-center border border-slate-100 shadow-sm">
                <div className="w-24 h-24 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-8 text-slate-200">
                  <svg className="w-12 h-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                  </svg>
                </div>
                <h3 className="text-2xl font-black text-slate-900 mb-2">Your inventory is empty</h3>
                <p className="text-slate-500 font-medium mb-10 max-w-sm mx-auto">Add your first product to start selling on the Multivendor platform today!</p>
                <button
                  onClick={() => setShowAddProductModal(true)}
                  className="px-10 py-4 bg-indigo-600 text-white font-black rounded-2xl hover:bg-indigo-700 shadow-xl shadow-indigo-200 transition-all active:scale-95"
                >
                  Create First Product
                </button>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Add Product Modal */}
      {showAddProductModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-md" onClick={() => setShowAddProductModal(false)}></div>
          <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col relative z-10 animate-in fade-in zoom-in duration-300">
            <div className="p-8 border-b border-slate-100 flex items-center justify-between flex-shrink-0 bg-white">
              <div>
                <h2 className="text-2xl font-black text-slate-900 tracking-tight">Add New Product</h2>
                <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-1">Fill in the details to list your product</p>
              </div>
              <button onClick={() => setShowAddProductModal(false)} className="w-10 h-10 bg-slate-100 hover:bg-slate-200 rounded-full flex items-center justify-center text-slate-500">✕</button>
            </div>
            <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
              <ProductForm 
                sellerId={seller?.profile?.id}
                onSuccess={() => {
                  setShowAddProductModal(false)
                  loadData()
                }}
                onCancel={() => setShowAddProductModal(false)}
              />
            </div>
          </div>
        </div>
      )}

      {/* Edit Product Modal */}
      {showEditModal && editingProduct && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-md" onClick={() => setShowEditModal(false)}></div>
          <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col relative z-10 animate-in fade-in zoom-in duration-300">
            <div className="p-8 border-b border-slate-100 flex items-center justify-between flex-shrink-0 bg-white">
              <div>
                <h2 className="text-2xl font-black text-slate-900 tracking-tight">Edit Product</h2>
                <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-1">Update product details and images</p>
              </div>
              <button onClick={() => setShowEditModal(false)} className="w-10 h-10 bg-slate-100 hover:bg-slate-200 rounded-full flex items-center justify-center text-slate-500">✕</button>
            </div>
            <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
              <EditProductForm 
                product={editingProduct}
                onSuccess={handleEditSuccess}
                onCancel={() => setShowEditModal(false)}
              />
            </div>
          </div>
        </div>
      )}

      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #e2e8f0; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #cbd5e1; }
      `}</style>
    </div>
  )
}

