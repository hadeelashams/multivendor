'use client'

import { useState, useEffect } from 'react'
import { getProductImages } from '@/lib/supabase/products'

interface ProductImageGalleryProps {
  productId: string
  primaryImage?: string
  className?: string
}

export default function ProductImageGallery({ productId, primaryImage, className = '' }: ProductImageGalleryProps) {
  const [images, setImages] = useState<any[]>([])
  const [currentImageIndex, setCurrentImageIndex] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchImages = async () => {
      try {
        const result = await getProductImages(productId)
        if (result.success) {
          // Use fetched images (they already include all images from product_images table)
          // Remove duplicates by URL to avoid showing the same image twice
          const uniqueImages = result.images || []
          
          // If primaryImage doesn't exist in fetched images, add it as first item
          const primaryExists = uniqueImages.some(img => img.image_url === primaryImage)
          const allImages = !primaryExists && primaryImage
            ? [{ image_url: primaryImage, is_primary: true }, ...uniqueImages]
            : uniqueImages
          
          setImages(allImages)
        }
      } catch (error) {
        console.error('Failed to fetch images:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchImages()
  }, [productId, primaryImage])

  if (loading || images.length === 0) {
    return (
      <div className={`bg-slate-100 flex items-center justify-center text-slate-300 ${className}`}>
        📦
      </div>
    )
  }

  const currentImage = images[currentImageIndex]

  return (
    <div className={`relative group bg-slate-50 overflow-hidden ${className}`}>
      {/* Main Image */}
      <img
        src={currentImage.image_url}
        alt={`Product image ${currentImageIndex + 1}`}
        className="w-full h-full object-cover"
      />

      {/* Navigation Arrows (visible on hover) */}
      {images.length > 1 && (
        <>
          <button
            onClick={() => setCurrentImageIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1))}
            className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/50 text-white p-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black/70"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <button
            onClick={() => setCurrentImageIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1))}
            className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/50 text-white p-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black/70"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>

          {/* Image Counter */}
          <div className="absolute bottom-2 right-2 bg-black/60 text-white text-xs px-2 py-1 rounded">
            {currentImageIndex + 1} / {images.length}
          </div>

          {/* Thumbnail Dots */}
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1">
            {images.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentImageIndex(index)}
                className={`w-2 h-2 rounded-full transition-all ${
                  index === currentImageIndex ? 'bg-white w-4' : 'bg-white/50 hover:bg-white/75'
                }`}
              />
            ))}
          </div>
        </>
      )}

      {/* Primary Badge */}
      {currentImage.is_primary && (
        <div className="absolute top-2 left-2 bg-indigo-500 text-white text-xs px-2 py-1 rounded font-semibold">
          Primary
        </div>
      )}
    </div>
  )
}
