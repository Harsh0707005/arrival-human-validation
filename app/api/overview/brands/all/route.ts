import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const brands = await prisma.brand.findMany({
      select: {
        id: true,
        name: true
      },
      orderBy: {
        name: 'asc'
      }
    })

    return NextResponse.json({
      success: true,
      brands
    })
  } catch (error: any) {
    console.error('Get all brands error:', error)
    return NextResponse.json({
      success: false,
      error: 'Failed to fetch brands',
      message: error.message
    }, { status: 500 })
  }
}

