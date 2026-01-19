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

    // Get products grouped by country and status for efficient counting
    const productsByCountryAndStatus = await prisma.product.groupBy({
      by: ['country_id', 'status'],
      where: {
        brand_id: brandId
      },
      _count: {
        id: true
      }
    })

    // Create maps for counts
    const totalCountMap = new Map<number, number>()
    const activeCountMap = new Map<number, number>()
    const inactiveCountMap = new Map<number, number>()

    // Initialize all countries with 0 counts
    countries.forEach(country => {
      totalCountMap.set(country.id, 0)
      activeCountMap.set(country.id, 0)
      inactiveCountMap.set(country.id, 0)
    })

    // Populate counts from grouped results
    productsByCountryAndStatus.forEach(group => {
      const countryId = group.country_id
      const count = group._count.id
      const status = group.status

      // Update total count
      totalCountMap.set(countryId, (totalCountMap.get(countryId) || 0) + count)

      // Update status-specific counts
      if (status === 'active') {
        activeCountMap.set(countryId, count)
      } else if (status === 'inactive') {
        inactiveCountMap.set(countryId, count)
      }
    })

    // Combine countries with their product counts
    const countriesWithCounts = countries
      .map(country => ({
        ...country,
        productCount: totalCountMap.get(country.id) || 0,
        activeCount: activeCountMap.get(country.id) || 0,
        inactiveCount: inactiveCountMap.get(country.id) || 0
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

