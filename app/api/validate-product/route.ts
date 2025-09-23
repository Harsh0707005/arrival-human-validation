import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { HTMLProxy } from '@/lib/htmlProxy'

export async function GET() {
  try {
    // Calculate date threshold (1 day ago)
    const oneDayAgo = new Date()
    oneDayAgo.setDate(oneDayAgo.getDate() - 1)
    
    // Get total count of products updated before 1 day ago
    const total = await prisma.product.count({
      where: {
        updatedAt: {
          lt: oneDayAgo
        }
      }
    })
    
    if (total === 0) {
      return NextResponse.json({ 
        error: 'No products found for validation',
        message: 'All products have been updated within the last 24 hours. Please try again later.'
      }, { status: 404 })
    }

    // Get random product with related data (only products not updated in last 1 day)
    const randomSkip = Math.floor(Math.random() * total)
    const product = await prisma.product.findFirst({
      where: {
        updatedAt: {
          lt: oneDayAgo
        }
      },
      skip: randomSkip,
      include: {
        brand: true,
        category: true,
        country: true
      }
    })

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
