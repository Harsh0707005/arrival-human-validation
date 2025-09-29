import { NextResponse } from 'next/server'
import { getAuthenticatedUser } from '@/lib/auth'

export async function GET(req: Request) {
  try {
    const user = await getAuthenticatedUser()
    
    if (!user) {
      return NextResponse.json({ 
        success: false, 
        message: 'Not authenticated' 
      }, { status: 401 })
    }

    return NextResponse.json({ 
      success: true, 
      user 
    })
  } catch (err: any) {
    console.error('Get user error:', err)
    return NextResponse.json({ 
      success: false, 
      error: 'Failed to get user', 
      message: err.message 
    }, { status: 500 })
  }
}