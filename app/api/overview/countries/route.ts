import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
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

    return NextResponse.json({
      success: true,
      countries
    })
  } catch (error: any) {
    console.error('Get countries error:', error)
    return NextResponse.json({
      success: false,
      error: 'Failed to fetch countries',
      message: error.message
    }, { status: 500 })
  }
}


