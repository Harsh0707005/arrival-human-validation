import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const brands = await prisma.brand.findMany({
      include: {
        _count: {
          select: {
            products: true
          }
        }
      },
      orderBy: {
        name: 'asc'
      }
    })

    const brandsWithCounts = brands.map(brand => ({
      id: brand.id,
      name: brand.name,
      productCount: brand._count.products
    }))

    return NextResponse.json({
      success: true,
      brands: brandsWithCounts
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
