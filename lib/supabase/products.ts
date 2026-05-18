// Product management functions

import { supabase } from '@/lib/supabase/client'

export interface ProductData {
  name: string
  description: string
  price: number
  category: string
  subcategory?: string
  stock: number
}

/**
 * Upload multiple product images to Supabase storage
 */
export async function uploadProductImages(productId: string, files: File[]) {
  try {
    const uploadedUrls: string[] = []

    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      const fileExt = file.name.split('.').pop()
      const fileName = `${productId}/${Date.now()}_${i}.${fileExt}`
      const filePath = `products/${fileName}`

      // Upload to Supabase storage
      const { data, error: uploadError } = await supabase.storage
        .from('product_image')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false,
        })

      if (uploadError) {
        console.error('Upload error:', uploadError)
        return {
          success: false,
          error: `Failed to upload image ${i + 1}`,
        }
      }

      // Get public URL
      const { data: publicData } = supabase.storage
        .from('product_image')
        .getPublicUrl(filePath)

      if (publicData?.publicUrl) {
        uploadedUrls.push(publicData.publicUrl)
      }
    }

    // Save image URLs to product_images table
    const imagesToInsert = uploadedUrls.map((url, index) => ({
      product_id: productId,
      image_url: url,
      display_order: index,
    }))

    const { error: insertError } = await supabase
      .from('product_images')
      .insert(imagesToInsert)

    if (insertError) {
      return {
        success: false,
        error: 'Failed to save image references',
      }
    }

    // Update product's primary image (first image)
    if (uploadedUrls.length > 0) {
      const { error: updateError } = await supabase
        .from('products')
        .update({ image_url: uploadedUrls[0] })
        .eq('id', productId)

      if (updateError) {
        console.error('Update error:', updateError)
      }
    }

    return {
      success: true,
      urls: uploadedUrls,
      message: `${uploadedUrls.length} images uploaded successfully`,
    }
  } catch (error) {
    console.error('Upload images error:', error)
    return {
      success: false,
      error: 'An unexpected error occurred during upload',
    }
  }
}

/**
 * Get product images
 */
export async function getProductImages(productId: string) {
  try {
    const { data: images, error } = await supabase
      .from('product_images')
      .select('*')
      .eq('product_id', productId)
      .order('display_order', { ascending: true })

    if (error) {
      return {
        success: false,
        error: error.message,
      }
    }

    return {
      success: true,
      images: images || [],
    }
  } catch (error) {
    console.error('Get product images error:', error)
    return {
      success: false,
      error: 'An unexpected error occurred',
    }
  }
}

/**
 * Delete product image
 */
export async function deleteProductImage(imageId: string, imageUrl: string) {
  try {
    // Delete from storage
    const urlParts = imageUrl.split('/product-images/')
    if (urlParts[1]) {
      const filePath = urlParts[1].split('?')[0] // Remove query params
      const { error: storageError } = await supabase.storage
        .from('product_image')
        .remove([filePath])

      if (storageError) {
        console.error('Storage delete error:', storageError)
      }
    }

    // Delete from database
    const { error } = await supabase
      .from('product_images')
      .delete()
      .eq('id', imageId)

    if (error) {
      return {
        success: false,
        error: error.message,
      }
    }

    return {
      success: true,
      message: 'Image deleted successfully',
    }
  } catch (error) {
    console.error('Delete image error:', error)
    return {
      success: false,
      error: 'An unexpected error occurred',
    }
  }
}

/**
 * Add a new product
 */
export async function addProduct(userId: string, data: ProductData) {
  try {
    const { data: product, error } = await supabase
      .from('products')
      .insert({
        seller_id: userId,
        name: data.name,
        description: data.description,
        price: data.price,
        category: data.category,
        subcategory: data.subcategory || null,
        stock: data.stock,
        status: 'active',
      })
      .select()

    if (error) {
      return {
        success: false,
        error: error.message,
      }
    }

    return {
      success: true,
      product: product?.[0],
      message: 'Product added successfully',
    }
  } catch (error) {
    console.error('Add product error:', error)
    return {
      success: false,
      error: 'An unexpected error occurred',
    }
  }
}

/**
 * Get all products for a seller
 */
export async function getSellerProducts(userId: string) {
  try {
    const { data: products, error } = await supabase
      .from('products')
      .select('*')
      .eq('seller_id', userId)
      .order('created_at', { ascending: false })

    if (error) {
      return {
        success: false,
        error: error.message,
      }
    }

    return {
      success: true,
      products: products || [],
    }
  } catch (error) {
    console.error('Get products error:', error)
    return {
      success: false,
      error: 'An unexpected error occurred',
    }
  }
}

/**
 * Update a product
 */
export async function updateProduct(productId: string, data: Partial<ProductData>) {
  try {
    const { data: product, error } = await supabase
      .from('products')
      .update({
        ...(data.name && { name: data.name }),
        ...(data.description && { description: data.description }),
        ...(data.price && { price: data.price }),
        ...(data.category && { category: data.category }),
        ...(data.subcategory !== undefined && { subcategory: data.subcategory }),
        ...(data.stock !== undefined && { stock: data.stock }),
        updated_at: new Date(),
      })
      .eq('id', productId)
      .select()

    if (error) {
      return {
        success: false,
        error: error.message,
      }
    }

    return {
      success: true,
      product: product?.[0],
    }
  } catch (error) {
    console.error('Update product error:', error)
    return {
      success: false,
      error: 'An unexpected error occurred',
    }
  }
}

/**
 * Delete a product
 */
export async function deleteProduct(productId: string) {
  try {
    const { error } = await supabase
      .from('products')
      .delete()
      .eq('id', productId)

    if (error) {
      return {
        success: false,
        error: error.message,
      }
    }

    return {
      success: true,
      message: 'Product deleted successfully',
    }
  } catch (error) {
    console.error('Delete product error:', error)
    return {
      success: false,
      error: 'An unexpected error occurred',
    }
  }
}
