import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const { productId, name, description, price, brand, category, country, currency, countryId, originalUrl } = body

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
    console.log('=====================================')

    // Find existing brand (no creation allowed)
    const brandRecord = await prisma.brand.findFirst({
      where: { name: brand }
    })
    
    if (!brandRecord) {
      return NextResponse.json({ 
        success: false, 
        error: 'Brand not found', 
        message: `Brand "${brand}" does not exist. Please select from the available brands.` 
      }, { status: 400 })
    }

    // Find or create category
    let categoryRecord = await prisma.category.findFirst({
      where: { name: category }
    })
    
    if (!categoryRecord) {
      categoryRecord = await prisma.category.create({
        data: { name: category }
      })
      console.log('Created new category:', categoryRecord.name)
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
        updatedAt: new Date()
      },
      include: {
        brand: true,
        category: true,
        country: true
      }
    })

    console.log('Product updated successfully:', {
      id: updatedProduct.id,
      name: updatedProduct.name,
      brand: updatedProduct.brand.name,
      category: updatedProduct.category.name,
      country: updatedProduct.country.name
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
        country: updatedProduct.country.name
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


