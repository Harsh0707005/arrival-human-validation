import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { HTMLProxy } from '@/lib/htmlProxy'
import { Prisma } from '@prisma/client'

export async function GET(request: Request) {
  try {
    // Get brandId from query parameters
    const { searchParams } = new URL(request.url)
    const brandIdParam = searchParams.get('brandId')
    const brandId = brandIdParam && brandIdParam !== 'any' ? parseInt(brandIdParam, 10) : null

    // Build where clause for brand filtering
    // Only show products that have a brand attached
    const brandWhere: Prisma.ProductWhereInput = brandId
      ? { brand_id: brandId }
      : { brand_id: { not: null } }

    // Get total count of products (with brand filter if applicable)
    const total = await prisma.product.count({
      where: brandWhere
    })
    
    if (total === 0) {
      return NextResponse.json({ 
        error: 'No products found for validation',
        message: brandId ? 'No products available for the selected brand.' : 'No products available in the database.'
      }, { status: 404 })
    }

    // First, check for products with unacknowledged feedback (with brand filter)
    const unacknowledgedFeedback = await prisma.productFeedback.findFirst({
      where: {
        acknowledged: false,
        product: brandWhere
      },
      include: {
        product: {
          include: {
            brand: true,
            category: true,
            country: true
          }
        }
      },
      orderBy: {
        createdAt: 'asc' // Get oldest feedback first
      }
    })

    let product

    if (unacknowledgedFeedback) {
      // Use product from unacknowledged feedback
      product = unacknowledgedFeedback.product
      console.log('Serving product with unacknowledged feedback:', product.name)
    } else {
      // No unacknowledged feedback, get the oldest-updated product (with brand filter)
      product = await prisma.product.findFirst({
        where: brandWhere,
        orderBy: {
          updatedAt: 'asc'
        },
        include: {
          brand: true,
          category: true,
          country: true
        }
      })
      console.log('Serving oldest-updated product:', product?.name)
    }

    // Get all countries for dropdown
    const countries = await prisma.country.findMany({
      select: {
        id: true,
        name: true,
        code: true,
        currency: true,
        currencySymbol: true
      },
      orderBy: {
        name: 'asc'
      }
    })

    // Get all brands for autocomplete
    const brands = await prisma.brand.findMany({
      select: {
        id: true,
        name: true
      },
      orderBy: {
        name: 'asc'
      }
    })

    // Get all categories for autocomplete
    const categories = await prisma.category.findMany({
      select: {
        id: true,
        name: true
      },
      orderBy: {
        name: 'asc'
      }
    })

    if (!product) {
      return NextResponse.json({ 
        error: 'No product found',
        message: 'Failed to fetch product from database'
      }, { status: 404 })
    }

    // Validate URL
    try {
      new URL(product.url)
    } catch (error) {
      return NextResponse.json({ 
        error: 'Invalid product URL in database',
        message: `Product "${product.name}" has invalid URL: ${product.url}`
      }, { status: 400 })
    }

    // Fetch and process HTML
    const proxy = new HTMLProxy()
    let processedHTML: string
    
    try {
      const html = await proxy.fetchHTML(product.url)
      processedHTML = proxy.processHTML(html, product.url)
    } catch (error: any) {
      console.warn(`Failed to fetch website for product ${product.name}:`, error.message)
      // Create a fallback HTML with just the product info
      processedHTML = `
        <div style="padding: 20px; font-family: Arial, sans-serif;">
          <h2>Website Preview Unavailable</h2>
          <p><strong>Product:</strong> ${product.name}</p>
          <p><strong>Brand:</strong> ${product.brand.name}</p>
          <p><strong>Price:</strong> ${product.price} ${product.country.currencySymbol}</p>
          <p><strong>URL:</strong> <a href="${product.url}" target="_blank">${product.url}</a></p>
          <p style="color: #666; margin-top: 20px;">
            <em>Unable to load website preview: ${error.message}</em>
          </p>
        </div>
      `
    }

    // Return product data + processed HTML + countries list + brands list
    return NextResponse.json({
      success: true,
      product: {
        id: product.id,
        name: product.name,
        description: product.description,
        price: product.price,
        url: product.url,
        brand: {
          id: product.brand.id,
          name: product.brand.name
        },
        category: {
          id: product.category.id,
          name: product.category.name
        },
        country: {
          id: product.country.id,
          name: product.country.name,
          code: product.country.code,
          currency: product.country.currency,
          currencySymbol: product.country.currencySymbol
        }
      },
      countries: countries,
      brands: brands,
      categories: categories,
      processedHTML: processedHTML
    })

  } catch (error: any) {
    console.error('Validate product API error:', error.message)
    return NextResponse.json({ 
      error: 'Failed to load validation data',
      message: error.message 
    }, { status: 500 })
  }
}
