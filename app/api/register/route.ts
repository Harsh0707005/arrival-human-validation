import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { hashPassword, generateToken, setAuthCookie } from '@/lib/auth'

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const { name, email, password } = body

    if (!name || !email || !password) {
      return NextResponse.json({ 
        success: false, 
        message: 'Name, email, and password are required' 
      }, { status: 400 })
    }

    // Check if email already exists
    const existingAnnotater = await prisma.dataAnnotater.findUnique({
      where: { email }
    })

    if (existingAnnotater) {
      return NextResponse.json({ 
        success: false, 
        message: 'Email already registered' 
      }, { status: 400 })
    }

    // Hash password
    const hashedPassword = await hashPassword(password)

    // Create new data annotater
    const annotater = await prisma.dataAnnotater.create({
      data: {
        name,
        email,
        password: hashedPassword
      }
    })

    // Generate JWT token
    const token = generateToken({
      id: annotater.id,
      email: annotater.email,
      name: annotater.name
    })

    // Set cookie
    await setAuthCookie(token)

    return NextResponse.json({ 
      success: true, 
      message: 'Registration successful',
      user: {
        id: annotater.id,
        name: annotater.name,
        email: annotater.email
      }
    })
  } catch (err: any) {
    console.error('Registration error:', err)
    return NextResponse.json({ 
      success: false, 
      error: 'Failed to register', 
      message: err.message 
    }, { status: 500 })
  }
}