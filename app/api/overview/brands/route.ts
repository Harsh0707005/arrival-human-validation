import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1', 10)
    const pageSize = parseInt(searchParams.get('pageSize') || '20', 10)
    const skip = (page - 1) * pageSize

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
