import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const brandId = searchParams.get('brandId')
    const categoryId = searchParams.get('categoryId')
    const countryId = searchParams.get('countryId')
    const page = parseInt(searchParams.get('page') || '1', 10)
    const pageSize = parseInt(searchParams.get('pageSize') || '20', 10)
    const skip = (page - 1) * pageSize

    const where: any = {}
    
    if (brandId) {
      where.brand_id = parseInt(brandId, 10)
    }
    
    if (categoryId) {
      where.category_id = parseInt(categoryId, 10)
    }

    if (countryId && countryId !== 'all') {
      where.country_id = parseInt(countryId, 10)
    }

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: {
          brand: {
            select: {
              id: true,
              name: true
            }
          },
          category: {
            select: {
              id: true,
              name: true
            }
          },
          country: {
            select: {
              id: true,
              name: true,
              code: true,
              currency: true,
              currencySymbol: true
            }
          }
        },
        orderBy: {
          name: 'asc'
        },
        skip,
        take: pageSize
      }),
      prisma.product.count({ where })
    ])

    const formattedProducts = products.map(product => ({
      id: product.id,
      name: product.name,
      description: product.description,
      url: product.url,
      price: product.price,
      sku_id: product.sku_id,
      images: product.images,
      status: product.status,
      lastInaccuracy: product.lastInaccuracy,
      validatedBy: product.validatedBy,
      createdAt: product.createdAt,
      updatedAt: product.updatedAt,
      brand: product.brand,
      category: product.category,
      country: product.country
    }))

    return NextResponse.json({
      success: true,
      products: formattedProducts,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize)
      }
    })
  } catch (error: any) {
    console.error('Get products error:', error)
    return NextResponse.json({
      success: false,
      error: 'Failed to fetch products',
      message: error.message
    }, { status: 500 })
  }
}
