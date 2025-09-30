import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyPassword, generateToken } from '@/lib/auth'

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const { email, password } = body

    if (!email || !password) {
      return NextResponse.json({ 
        success: false, 
        message: 'Email and password are required' 
      }, { status: 400 })
    }

    // Find the data annotater by email
    const annotater = await prisma.dataAnnotater.findUnique({
      where: { email }
    })

    if (!annotater) {
      return NextResponse.json({ 
        success: false, 
        message: 'Invalid email or password' 
      }, { status: 401 })
    }

    // Verify password
    const isValidPassword = await verifyPassword(password, annotater.password)

    if (!isValidPassword) {
      return NextResponse.json({ 
        success: false, 
        message: 'Invalid email or password' 
      }, { status: 401 })
    }

    // Generate JWT token
    const token = generateToken({
      id: annotater.id,
      email: annotater.email,
      name: annotater.name,
      isAdmin: annotater.isAdmin
    })

    const res = NextResponse.json({ 
      success: true, 
      message: 'Login successful',
      user: {
        id: annotater.id,
        name: annotater.name,
        email: annotater.email,
        isAdmin: annotater.isAdmin
      }
    })
    res.cookies.set('auth_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60,
      path: '/'
    })
    return res
  } catch (err: any) {
    console.error('Login error:', err)
    return NextResponse.json({ 
      success: false, 
      error: 'Failed to login', 
      message: err.message 
    }, { status: 500 })
  }
}