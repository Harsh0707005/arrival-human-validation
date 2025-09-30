import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthenticatedUser, hashPassword } from '@/lib/auth'

export async function GET() {
  // Ensure admin
  const user = await getAuthenticatedUser()
  if (!user || !user.isAdmin) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 })
  }

  const annotaters = await prisma.dataAnnotater.findMany({
    orderBy: { createdAt: 'desc' },
    select: { id: true, name: true, email: true, isAdmin: true }
  })

  return NextResponse.json({ success: true, annotaters })
}

export async function POST(req: Request) {
  const user = await getAuthenticatedUser()
  if (!user || !user.isAdmin) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await req.json()
    const { name, email, password, isAdmin } = body
    if (!name || !email || !password) {
      return NextResponse.json({ success: false, message: 'Name, email and password are required' }, { status: 400 })
    }
    const existing = await prisma.dataAnnotater.findUnique({ where: { email } })
    if (existing) {
      return NextResponse.json({ success: false, message: 'Email already exists' }, { status: 400 })
    }
    const hashed = await hashPassword(password)
    const annotater = await prisma.dataAnnotater.create({
      data: { 
        name, 
        email, 
        password: hashed, 
        isAdmin: Boolean(isAdmin),
        updatedAt: new Date()
      }
    })
    return NextResponse.json({ success: true, annotater: { id: annotater.id, name: annotater.name, email: annotater.email, isAdmin: annotater.isAdmin } })
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err.message || 'Failed to create annotater' }, { status: 500 })
  }
}

export async function PATCH(req: Request) {
  const user = await getAuthenticatedUser()
  if (!user || !user.isAdmin) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await req.json()
    const { id, password } = body
    if (!id || !password) {
      return NextResponse.json({ success: false, message: 'ID and password are required' }, { status: 400 })
    }
    
    const hashed = await hashPassword(password)
    const annotater = await prisma.dataAnnotater.update({
      where: { id: parseInt(id) },
      data: { 
        password: hashed,
        updatedAt: new Date()
      },
      select: { id: true, name: true, email: true, isAdmin: true }
    })
    
    return NextResponse.json({ success: true, annotater })
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err.message || 'Failed to update password' }, { status: 500 })
  }
}


