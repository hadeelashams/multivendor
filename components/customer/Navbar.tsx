'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { getCurrentCustomer, logoutSeller } from '@/lib/supabase/auth'
import { useRouter } from 'next/navigation'

export default function Navbar() {
  const router = useRouter()
  const pathname = usePathname()
  const [customer, setCustomer] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const checkUser = async () => {
      const result = await getCurrentCustomer()
      if (result.success) {
        setCustomer(result.profile)
      }
      setLoading(false)
    }
    checkUser()
  }, [])

  const handleLogout = async () => {
    await logoutSeller()
    setCustomer(null)
    router.refresh()
  }

  const isActive = (path: string) => {
    return pathname === path || (path === '/' && pathname === '/')
  }

  return (
    <div className="w-full">
      {/* Modern Header */}
      <nav className="h-16 bg-slate-900 border-b border-slate-800 px-6 lg:px-12 flex items-center justify-between sticky top-0 z-[100]">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 group">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center group-hover:bg-blue-700 transition-colors">
            <span className="text-white font-black text-lg">M</span>
          </div>
          <span className="text-white font-black text-xl tracking-tighter hidden sm:inline">Mixtas</span>
        </Link>

        {/* Center Navigation */}
        <div className="hidden md:flex items-center gap-10 text-sm font-bold text-slate-300">
          <Link 
            href="/" 
            className={`transition-colors ${
              isActive('/') 
                ? 'text-blue-400 border-b-2 border-blue-400 pb-1' 
                : 'hover:text-white'
            }`}
          >
            Home
          </Link>
          <Link 
            href="/product" 
            className={`transition-colors ${
              isActive('/product') 
                ? 'text-blue-400 border-b-2 border-blue-400 pb-1' 
                : 'hover:text-white'
            }`}
          >
            Products
          </Link>
          <Link 
            href="/wishlist" 
            className={`flex items-center gap-1 transition-colors ${
              isActive('/wishlist') 
                ? 'text-blue-400 border-b-2 border-blue-400 pb-1' 
                : 'hover:text-white'
            }`}
          >
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
            </svg>
            Wishlist
          </Link>
          <Link 
            href="/cart" 
            className={`flex items-center gap-1 transition-colors ${
              isActive('/cart') 
                ? 'text-blue-400 border-b-2 border-blue-400 pb-1' 
                : 'hover:text-white'
            }`}
          >
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
              <path d="M7 18c-1.1 0-1.99.9-1.99 2S5.9 22 7 22s2-.9 2-2-.9-2-2-2zM1 2v2h2l3.6 7.59-1.35 2.45c-.16.28-.25.61-.25.96 0 1.1.9 2 2 2h12v-2H7.42c-.14 0-.25-.11-.25-.25l.03-.12.9-1.63h7.45c.75 0 1.41-.41 1.75-1.03l3.58-6.49c.08-.14.12-.31.12-.48 0-.55-.45-1-1-1H5.21l-.94-2H1zm16 16c-1.1 0-1.99.9-1.99 2s.89 2 1.99 2 2-.9 2-2-.9-2-2-2z"/>
            </svg>
            Cart
          </Link>
          {customer && (
            <Link 
              href="/orders" 
              className={`transition-colors ${
                isActive('/orders') 
                  ? 'text-blue-400 border-b-2 border-blue-400 pb-1' 
                  : 'hover:text-white'
              }`}
            >
              Orders
            </Link>
          )}
        </div>

        {/* Right Section - Search and Profile */}
        <div className="flex items-center gap-4">
          {/* Search Input */}
          <div className="hidden sm:flex items-center bg-slate-800 px-3 py-2 rounded-lg border border-slate-700 focus-within:border-blue-500 transition-colors">
            <input 
              type="text" 
              placeholder="Search..." 
              className="bg-transparent border-none text-xs w-40 text-white focus:ring-0 focus:outline-none placeholder:text-slate-500" 
            />
            <svg className="w-4 h-4 text-slate-500 hover:text-blue-400 transition-colors cursor-pointer" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>

          {/* Profile Icon */}
          <div className="flex items-center justify-center w-8 h-8 bg-blue-600 text-white rounded-lg cursor-pointer hover:bg-blue-700 transition-colors">
            {customer ? (
              <span className="text-xs font-bold">{customer.full_name?.charAt(0).toUpperCase()}</span>
            ) : (
              <Link href="/login">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
                </svg>
              </Link>
            )}
          </div>

          {customer && (
            <button 
              onClick={handleLogout}
              className="text-xs font-bold text-red-400 hover:text-red-300 uppercase tracking-tighter transition-colors"
            >
              Logout
            </button>
          )}
        </div>
      </nav>
    </div>
  )
}
