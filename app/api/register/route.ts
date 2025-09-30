import { NextResponse } from 'next/server'

export async function POST(req: Request) {
  return NextResponse.json({
    success: false,
    message: 'Sign-ups are temporarily disabled'
  }, { status: 403 })
}