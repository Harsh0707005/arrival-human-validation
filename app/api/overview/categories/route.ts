import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const categories = await prisma.category.findMany({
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

    const categoriesWithCounts = categories.map(category => ({
      id: category.id,
      name: category.name,
      productCount: category._count.products
    }))

    return NextResponse.json({
      success: true,
      categories: categoriesWithCounts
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
