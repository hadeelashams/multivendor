'use client'

import { useState, useEffect } from 'react'
import { updateProduct, ProductData, getProductImages, deleteProductImage, uploadProductImages } from '@/lib/supabase/products'

interface EditProductFormProps {
  product: any
  onSuccess: () => void
  onCancel: () => void
}

export default function EditProductForm({ product, onSuccess, onCancel }: EditProductFormProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const categorySubcategories: Record<string, string[]> = {
    Clothing: ['tshirt', 'shirt', 'dress', 'top', 'jeans', 'skirt', 'jacket', 'other'],
    Footwear: ['sneakers', 'formal', 'boots', 'sandals', 'slippers', 'other'],
    Bag: ['backpack', 'handbag', 'travel', 'wallet', 'other'],
    Watch: ['analog', 'digital', 'smartwatch', 'chronograph', 'other'],
    Glass: ['sunglasses', 'reading', 'frames', 'other'],
    Perfume: ['eau_de_parfum', 'eau_de_toilette', 'cologne', 'body_spray', 'other'],
    Jewels: ['necklace', 'earrings', 'ring', 'bracelet', 'other'],
  }

  const defaultSubcategory = product.subcategory || (product.category ? (categorySubcategories[product.category]?.[0] || '') : 'tshirt')

  const [formData, setFormData] = useState<ProductData>({
    name: product.name || '',
    description: product.description || '',
    price: product.price || 0,
    category: product.category || 'Clothing',
    subcategory: defaultSubcategory,
    stock: product.stock || 0,
  })
  const [productImages, setProductImages] = useState<any[]>([])
  const [selectedImages, setSelectedImages] = useState<File[]>([])
  const [imagePreviews, setImagePreviews] = useState<string[]>([])
  const [loadingImages, setLoadingImages] = useState(true)

  const categories = [
    'Clothing',
    'Footwear',
    'Bag',
    'Watch',
    'Glass',
    'Perfume',
    'Jewels',
  ]

  useEffect(() => {
    loadProductImages()
  }, [])

  const loadProductImages = async () => {
    try {
      const result = await getProductImages(product.id)
      if (result.success) {
        setProductImages(result.images || [])
      }
    } catch (err) {
      console.error('Error loading images:', err)
    } finally {
      setLoadingImages(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    if (name === 'category') {
      const subs = categorySubcategories[value] || []
      setFormData((prev) => ({
        ...prev,
        category: value,
        subcategory: subs[0] || '',
      }))
    } else {
      setFormData((prev) => ({
        ...prev,
        [name]: name === 'price' || name === 'stock' ? Number(value) : value,
      }))
    }
  }

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    
    if (selectedImages.length + files.length > 10) {
      setError('Maximum 10 images allowed per product')
      return
    }

    setSelectedImages((prev) => [...prev, ...files])
    files.forEach((file) => {
      const reader = new FileReader()
      reader.onload = (event) => {
        setImagePreviews((prev) => [...prev, event.target?.result as string])
      }
      reader.readAsDataURL(file)
    })
    setError(null)
  }

  const removeImage = (index: number) => {
    setSelectedImages((prev) => prev.filter((_, i) => i !== index))
    setImagePreviews((prev) => prev.filter((_, i) => i !== index))
  }

  const deleteExistingImage = async (imageId: string, imageUrl: string) => {
    if (!confirm('Delete this image?')) return

    try {
      const result = await deleteProductImage(imageId, imageUrl)
      if (result.success) {
        await loadProductImages()
      } else {
        alert(result.error || 'Failed to delete image')
      }
    } catch (err) {
      console.error('Error deleting image:', err)
    }
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    
    if (!formData.name.trim() || !formData.description.trim()) {
      setError('Please fill in all fields')
      return
    }

    setLoading(true)
    setError(null)
    setSuccess(false)

    try {
      // Update product details
      const updateResult = await updateProduct(product.id, formData)
      if (!updateResult.success) {
        setError(updateResult.error || 'Failed to update product')
        setLoading(false)
        return
      }

      // Upload new images if any
      if (selectedImages.length > 0) {
        const uploadResult = await uploadProductImages(product.id, selectedImages)
        if (!uploadResult.success) {
          setError(uploadResult.error || 'Failed to upload images')
          setLoading(false)
          return
        }
      }

      setSuccess(true)
      setTimeout(() => {
        onSuccess()
      }, 1000)
    } catch (err) {
      console.error('Submit error:', err)
      setError('An unexpected error occurred')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-sm font-medium">
          {error}
        </div>
      )}

      {success && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-700 text-sm font-medium">
          Product updated successfully!
        </div>
      )}

      <div>
        <label className="block text-sm font-bold text-slate-700 mb-2">Product Name</label>
        <input
          type="text"
          name="name"
          value={formData.name}
          onChange={handleChange}
          placeholder="Enter product name"
          className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 transition-all"
          required
        />
      </div>

      <div>
        <label className="block text-sm font-bold text-slate-700 mb-2">Description</label>
        <textarea
          name="description"
          value={formData.description}
          onChange={handleChange}
          placeholder="Enter product description"
          rows={4}
          className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 transition-all resize-none"
          required
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-bold text-slate-700 mb-2">Price</label>
          <input
            type="number"
            name="price"
            value={formData.price}
            onChange={handleChange}
            placeholder="0.00"
            step="0.01"
            min="0"
            className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 transition-all"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-bold text-slate-700 mb-2">Stock</label>
          <input
            type="number"
            name="stock"
            value={formData.stock}
            onChange={handleChange}
            placeholder="0"
            min="0"
            className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 transition-all"
            required
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-bold text-slate-700 mb-2">Category</label>
          <select
            name="category"
            value={formData.category}
            onChange={handleChange}
            className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 transition-all"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-bold text-slate-700 mb-2">Subcategory</label>
          <select
            name="subcategory"
            value={formData.subcategory || ''}
            onChange={handleChange}
            className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 transition-all"
          >
            {(categorySubcategories[formData.category] || []).map((sub) => (
              <option key={sub} value={sub}>
                {sub.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Current Images */}
      {!loadingImages && productImages.length > 0 && (
        <div>
          <label className="block text-sm font-bold text-slate-700 mb-3">Current Images</label>
          <div className="grid grid-cols-3 gap-3">
            {productImages.map((image, index) => (
              <div key={image.id} className="relative group">
                <img
                  src={image.image_url}
                  alt={`Product ${index + 1}`}
                  className="w-full h-24 object-cover rounded-lg border border-slate-200"
                />
                {index === 0 && (
                  <span className="absolute top-1 left-1 bg-indigo-600 text-white text-xs font-bold px-2 py-1 rounded">
                    Primary
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => deleteExistingImage(image.id, image.image_url)}
                  className="absolute inset-0 bg-black/0 hover:bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all rounded-lg"
                >
                  <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M6 18L18 6M6 6l12 12" stroke="currentColor" strokeWidth={2} />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* New Images Section */}
      <div>
        <label className="block text-sm font-bold text-slate-700 mb-3">
          Add New Images ({selectedImages.length}/10)
        </label>
        
        <div>
          {imagePreviews.length > 0 && (
            <div className="grid grid-cols-3 gap-3 mb-4">
              {imagePreviews.map((preview, index) => (
                <div key={index} className="relative group">
                  <img
                    src={preview}
                    alt={`Preview ${index + 1}`}
                    className="w-full h-24 object-cover rounded-lg border border-slate-200"
                  />
                  {index === 0 && productImages.length === 0 && (
                    <span className="absolute top-1 left-1 bg-indigo-600 text-white text-xs font-bold px-2 py-1 rounded">
                      Primary
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => removeImage(index)}
                    className="absolute inset-0 bg-black/0 hover:bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all rounded-lg"
                  >
                    <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M6 18L18 6M6 6l12 12" stroke="currentColor" strokeWidth={2} />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          )}
          
          {selectedImages.length < 10 && (
            <label className="block border-2 border-dashed border-slate-300 rounded-xl p-8 cursor-pointer hover:border-indigo-500 hover:bg-indigo-50 transition-all">
              <input
                type="file"
                multiple
                accept="image/*"
                onChange={handleImageSelect}
                className="hidden"
              />
              <div className="text-center">
                <svg className="w-8 h-8 mx-auto text-slate-400 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                <p className="text-slate-600 font-medium">Drag images here or click to browse</p>
                <p className="text-xs text-slate-500 mt-1">Max 10 images per product</p>
              </div>
            </label>
          )}
        </div>
      </div>

      <div className="flex gap-3 pt-6 border-t border-slate-200">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 px-6 py-3 border border-slate-300 text-slate-700 font-bold rounded-xl hover:bg-slate-50 transition-all"
          disabled={loading}
        >
          Cancel
        </button>
        <button
          type="submit"
          className="flex-1 px-6 py-3 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          disabled={loading}
        >
          {loading ? 'Updating...' : 'Update Product'}
        </button>
      </div>
    </form>
  )
}
