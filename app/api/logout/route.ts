import { NextResponse } from 'next/server'
import { clearAuthCookie } from '@/lib/auth'

export async function POST(req: Request) {
  try {
    await clearAuthCookie()
    
    return NextResponse.json({ 
      success: true, 
      message: 'Logout successful' 
    })
  } catch (err: any) {
    console.error('Logout error:', err)
    return NextResponse.json({ 
      success: false, 
      error: 'Failed to logout', 
      message: err.message 
    }, { status: 500 })
  }
}