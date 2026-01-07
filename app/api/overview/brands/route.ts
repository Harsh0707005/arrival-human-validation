import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1', 10)
    const pageSize = parseInt(searchParams.get('pageSize') || '20', 10)
    const skip = (page - 1) * pageSize
    const countryId = searchParams.get('countryId')

    // If countryId is provided, filter brands by products in that country
    if (countryId && countryId !== 'all') {
      const countryIdNum = parseInt(countryId, 10)
      
      // Get all products in this country to extract unique brand IDs
      const productsInCountry = await prisma.product.findMany({
        where: {
          country_id: countryIdNum,
          brand_id: { not: null }
        },
        select: {
          brand_id: true
        }
      })

      // Extract unique brand IDs
      const brandIdSet = new Set<number>()
      productsInCountry.forEach(p => {
        if (p.brand_id !== null) {
          brandIdSet.add(p.brand_id)
        }
      })
      const brandIds = Array.from(brandIdSet)

      if (brandIds.length === 0) {
        return NextResponse.json({
          success: true,
          brands: [],
          pagination: {
            page,
            pageSize,
            total: 0,
            totalPages: 0
          }
        })
      }

      // Get brands with product counts filtered by country
      const [brands, total] = await Promise.all([
        prisma.brand.findMany({
          where: {
            id: { in: brandIds }
          },
          include: {
            _count: {
              select: {
                products: {
                  where: {
                    country_id: countryIdNum
                  }
                }
              }
            }
          },
          orderBy: {
            name: 'asc'
          },
          skip,
          take: pageSize
        }),
        prisma.brand.count({
          where: {
            id: { in: brandIds }
          }
        })
      ])

      const brandsWithCounts = brands.map(brand => ({
        id: brand.id,
        name: brand.name,
        productCount: brand._count.products
      }))

      return NextResponse.json({
        success: true,
        brands: brandsWithCounts,
        pagination: {
          page,
          pageSize,
          total,
          totalPages: Math.ceil(total / pageSize)
        }
      })
    }

    // Default behavior: all brands
    const [brands, total] = await Promise.all([
      prisma.brand.findMany({
        include: {
          _count: {
            select: {
              products: true
            }
          }
        },
        orderBy: {
          name: 'asc'
        },
        skip,
        take: pageSize
      }),
      prisma.brand.count()
    ])

    const brandsWithCounts = brands.map(brand => ({
      id: brand.id,
      name: brand.name,
      productCount: brand._count.products
    }))

    return NextResponse.json({
      success: true,
      brands: brandsWithCounts,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize)
      }
    })
  } catch (error: any) {
    console.error('Get brands error:', error)
    return NextResponse.json({
      success: false,
      error: 'Failed to fetch brands',
      message: error.message
    }, { status: 500 })
  }
}
