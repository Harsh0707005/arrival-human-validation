import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function GET() {
  try {
    const total = await prisma.product.count()
    
    if (total === 0) {
      return NextResponse.json({ 
        error: "No products found in database"
      }, { status: 404 })
    }

    const randomSkip = Math.floor(Math.random() * total)
    const product = await prisma.product.findFirst({
      skip: randomSkip,
      include: {
        brand: true,
        category: true,
        country: true
      }
    })

    if (!product) {
      return NextResponse.json({ 
        error: "No product found"
      }, { status: 404 })
    }

    return NextResponse.json({ 
      success: true,
      product: {
        id: product.id,
        name: product.name,
        description: product.description,
        price: product.price,
        url: product.url,
        brand: product.brand ? {
          id: product.brand.id,
          name: product.brand.name
        } : null,
        category: {
          id: product.category.id,
          name: product.category.name
        },
        country: {
          id: product.country.id,
          name: product.country.name,
          currencySymbol: product.country.currencySymbol
        }
      }
    })

  } catch (error: any) {
    return NextResponse.json({ 
      error: "Failed to fetch random product",
      message: error.message 
    }, { status: 500 })
  }
}
