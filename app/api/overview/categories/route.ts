import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1', 10)
    const pageSize = parseInt(searchParams.get('pageSize') || '20', 10)
    const skip = (page - 1) * pageSize

    const [categories, total] = await Promise.all([
      prisma.category.findMany({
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
      prisma.category.count()
    ])

    const categoriesWithCounts = categories.map(category => ({
      id: category.id,
      name: category.name,
      productCount: category._count.products
    }))

    return NextResponse.json({
      success: true,
      categories: categoriesWithCounts,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize)
      }
    })
  } catch (error: any) {
    console.error('Get categories error:', error)
    return NextResponse.json({
      success: false,
      error: 'Failed to fetch categories',
      message: error.message
    }, { status: 500 })
  }
}
