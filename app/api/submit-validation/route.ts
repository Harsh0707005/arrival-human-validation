import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { AdminApprovalStatus, ProductInaccuracyType } from '@prisma/client'
import { getAuthenticatedUser } from '@/lib/auth'

export async function POST(req: Request) {
  try {
    // Check authentication
    const user = await getAuthenticatedUser()
    
    if (!user) {
      return NextResponse.json({ 
        success: false, 
        message: 'Unauthorized. Please login first.' 
      }, { status: 401 })
    }

    const body = await req.json()
    const { productId, name, description, price, brand, category, country, currency, countryId, originalUrl, inaccuracyTypes, productAbsent } = body
    
    const parsedInaccuracyTypes = inaccuracyTypes ? JSON.parse(inaccuracyTypes) : []

    console.log('=== PRODUCT VALIDATION SUBMISSION ===')
    console.log('Timestamp:', new Date().toISOString())
    console.log('Product ID:', productId)
    console.log('Product Name:', name)
    console.log('Brand:', brand)
    console.log('Category:', category)
    console.log('Price:', price)
    console.log('Description:', description)
    console.log('Country ID:', countryId)
    console.log('Country:', country)
    console.log('Currency (from country):', currency)
    console.log('Original URL:', originalUrl)
    console.log('Inaccuracy Types:', parsedInaccuracyTypes && parsedInaccuracyTypes.length > 0 ? parsedInaccuracyTypes.join(', ') : 'None')
    console.log('=====================================')

    // Find existing brand or create new one
    let brandRecord = await prisma.brand.findFirst({
      where: { name: brand }
    })
    
    if (!brandRecord) {
      // Create new brand with pending approval status
      brandRecord = await prisma.brand.create({
        data: { 
          name: brand,
          isAdminApproved: AdminApprovalStatus.pending
        }
      })
      console.log('Created new brand:', brandRecord.name, 'with status: pending')
    }

    // Find or create category
    let categoryRecord = await prisma.category.findFirst({
      where: { name: category }
    })
    
    if (!categoryRecord) {
      categoryRecord = await prisma.category.create({
        data: { 
          name: category,
          isAdminApproved: AdminApprovalStatus.pending
        }
      })
      console.log('Created new category:', categoryRecord.name, 'with status: pending')
    }

    // Update the product with validated information
    // console.log(countryId)
    const updatedProduct = await prisma.product.update({
      where: { id: parseInt(productId) },
      data: {
        name: name,
        description: description,
        price: parseFloat(price),
        brand_id: brandRecord.id,
        category_id: categoryRecord.id,
        country_id: parseInt(countryId),
        lastInaccuracy: parsedInaccuracyTypes && parsedInaccuracyTypes.length > 0 ? parsedInaccuracyTypes as ProductInaccuracyType[] : [],
        validatedBy: user.id, // Link the authenticated annotater
        status: productAbsent ? 'inactive' : 'active', // Set to inactive if product absent
        updatedAt: new Date()
      },
      include: {
        brand: true,
        category: true,
        country: true,
        DataAnnotater: true
      }
    })

    // Mark all unacknowledged feedback for this product as acknowledged
    await prisma.productFeedback.updateMany({
      where: {
        productId: parseInt(productId),
        acknowledged: false
      },
      data: {
        acknowledged: true
      }
    })

    console.log('Marked all unacknowledged feedback as acknowledged for product:', updatedProduct.name)

    console.log('Product updated successfully:', {
      id: updatedProduct.id,
      name: updatedProduct.name,
      brand: updatedProduct.brand.name,
      category: updatedProduct.category.name,
      country: updatedProduct.country.name,
      validatedBy: updatedProduct.DataAnnotater?.name
    })

    return NextResponse.json({ 
      success: true, 
      message: 'Product validation submitted and updated successfully', 
      timestamp: new Date().toISOString(),
      updatedProduct: {
        id: updatedProduct.id,
        name: updatedProduct.name,
        brand: updatedProduct.brand.name,
        category: updatedProduct.category.name,
        country: updatedProduct.country.name,
        validatedBy: updatedProduct.DataAnnotater?.name
      }
    })
  } catch (err: any) {
    console.error('Error updating product:', err)
    return NextResponse.json({ 
      success: false, 
      error: 'Failed to submit validation', 
      message: err.message 
    }, { status: 500 })
  }
}


