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
      {/* Minimalist Header */}
      <nav className="h-16 bg-gradient-to-r from-[#d4f1ed] to-[#c8e6e0] border-b border-[#b8dfd8] px-6 lg:px-12 flex items-center justify-between sticky top-0 z-[100]">
        {/* Logo */}
        <Link href="/" className="flex items-center">
          <svg className="w-8 h-8 text-[#1a6b5e]" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm3.5-9c.83 0 1.5-.67 1.5-1.5S16.33 8 15.5 8 14 8.67 14 9.5s.67 1.5 1.5 1.5zm-7 0c.83 0 1.5-.67 1.5-1.5S9.33 8 8.5 8 7 8.67 7 9.5 7.67 11 8.5 11zm3.5 6.5c2.33 0 4.31-1.46 5.11-3.5H6.89c.8 2.04 2.78 3.5 5.11 3.5z"/>
          </svg>
        </Link>

        {/* Center Navigation */}
        <div className="hidden md:flex items-center gap-10 text-sm font-bold text-[#333]">
          <Link 
            href="/" 
            className={`transition-colors ${
              isActive('/') 
                ? 'text-[#1a6b5e] border-b-2 border-[#1a6b5e] pb-1' 
                : 'hover:text-[#1a6b5e]'
            }`}
          >
            Home
          </Link>
          <Link 
            href="/product" 
            className={`transition-colors ${
              isActive('/product') 
                ? 'text-[#1a6b5e] border-b-2 border-[#1a6b5e] pb-1' 
                : 'hover:text-[#1a6b5e]'
            }`}
          >
            Product
          </Link>
          <Link 
            href="/wishlist" 
            className={`flex items-center gap-1 transition-colors ${
              isActive('/wishlist') 
                ? 'text-[#1a6b5e] border-b-2 border-[#1a6b5e] pb-1' 
                : 'hover:text-[#1a6b5e]'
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
                ? 'text-[#1a6b5e] border-b-2 border-[#1a6b5e] pb-1' 
                : 'hover:text-[#1a6b5e]'
            }`}
          >
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
              <path d="M9 2c-1.05 0-2.05.216-2.99.584-1.35.544-2.55 1.53-3.34 2.77C1.04 6.83.5 8.46.5 10.25c0 4.93 3.81 8.97 8.68 9.23v1.52h2.64v-1.52c4.87-.26 8.68-4.3 8.68-9.23 0-1.79-.54-3.42-1.46-4.89-.79-1.24-1.99-2.23-3.34-2.77C17.05 2.216 16.05 2 15 2H9zm-.32 6h6.64c1.1 0 2 .9 2 2v2c0 1.1-.9 2-2 2H8.68c-1.1 0-2-.9-2-2v-2c0-1.1.9-2 2-2z"/>
            </svg>
            Cart
          </Link>
          {customer && (
            <Link 
              href="/orders" 
              className={`transition-colors ${
                isActive('/orders') 
                  ? 'text-[#1a6b5e] border-b-2 border-[#1a6b5e] pb-1' 
                  : 'hover:text-[#1a6b5e]'
              }`}
            >
              Orders
            </Link>
          )}
          <Link href="#" className="hover:text-[#1a6b5e] transition-colors">About</Link>
          <Link href="#" className="hover:text-[#1a6b5e] transition-colors">Contact</Link>
        </div>

        {/* Right Section - Search and Profile */}
        <div className="flex items-center gap-4">
          {/* Search Input */}
          <div className="hidden sm:flex items-center bg-white px-3 py-2 rounded-lg border border-[#b8dfd8] focus-within:border-[#1a6b5e]">
            <input 
              type="text" 
              placeholder="Type here" 
              className="bg-transparent border-none text-xs w-40 focus:ring-0 focus:outline-none placeholder:text-[#1a6b5e]" 
            />
            <svg className="w-4 h-4 text-[#1a6b5e]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>

          {/* Profile Icon */}
          <div className="flex items-center justify-center w-8 h-8 bg-[#d4a574] text-white rounded-full cursor-pointer hover:bg-[#1a6b5e] transition-colors">
            {customer ? (
              <span className="text-xs font-bold">{customer.full_name.charAt(0).toUpperCase()}</span>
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
              className="text-[10px] font-bold text-rose-500 hover:text-rose-600 uppercase tracking-tighter"
            >
              Logout
            </button>
          )}
        </div>
      </nav>
    </div>
  )
}
