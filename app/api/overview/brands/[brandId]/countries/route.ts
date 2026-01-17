import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ brandId: string }> }
) {
  try {
    const { brandId: brandIdParam } = await params
    const brandId = parseInt(brandIdParam, 10)

    if (isNaN(brandId)) {
      return NextResponse.json({
        success: false,
        error: 'Invalid brand ID'
      }, { status: 400 })
    }

    // Get total product count for this brand
    const totalProducts = await prisma.product.count({
      where: {
        brand_id: brandId
      }
    })

    // Get products grouped by country with counts
    const productsByCountry = await prisma.product.groupBy({
      by: ['country_id'],
      where: {
        brand_id: brandId
      },
      _count: {
        id: true
      }
    })

    if (productsByCountry.length === 0) {
      return NextResponse.json({
        success: true,
        totalProducts: 0,
        countries: []
      })
    }

    // Get country IDs
    const countryIds = productsByCountry.map(p => p.country_id)

    // Get all countries in one query
    const countries = await prisma.country.findMany({
      where: {
        id: { in: countryIds }
      },
      select: {
        id: true,
        name: true,
        code: true,
        currency: true,
        currencySymbol: true
      }
    })

    // Create a map of country_id to product count
    const countMap = new Map<number, number>()
    productsByCountry.forEach(p => {
      countMap.set(p.country_id, p._count.id)
    })

    // Combine countries with their product counts
    const countriesWithCounts = countries
      .map(country => ({
        ...country,
        productCount: countMap.get(country.id) || 0
      }))
      .sort((a, b) => a.name.localeCompare(b.name))

    return NextResponse.json({
      success: true,
      totalProducts,
      countries: countriesWithCounts
    })
  } catch (error: any) {
    console.error('Get brand countries error:', error)
    return NextResponse.json({
      success: false,
      error: 'Failed to fetch brand countries',
      message: error.message
    }, { status: 500 })
  }
}

