import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
// Note: Avoid verifying JWT in Edge middleware; decode payload only

// Paths that require authentication
const protectedPaths = ['/validate']
// Admin-only routes
const adminPaths = ['/admin']
// Admin public routes (no auth required)
const adminPublicPaths = ['/admin/login']

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  
  // Check if the path requires authentication
  const isProtectedPath = protectedPaths.some(path => pathname.startsWith(path))
  const isAdminPath = adminPaths.some(path => pathname.startsWith(path))
  const isAdminPublic = adminPublicPaths.some(path => pathname === path)
  
  if (isProtectedPath || (isAdminPath && !isAdminPublic)) {
    const token = request.cookies.get('auth_token')?.value
    
    if (!token) {
      // Redirect to appropriate login page
      return NextResponse.redirect(new URL(isAdminPath ? '/admin/login' : '/login', request.url))
    }
    
    // Edge-safe: decode payload without verifying signature
    const payloadPart = token.split('.')[1]
    let decoded: any = null
    try {
      const json = Buffer.from(payloadPart.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf-8')
      decoded = JSON.parse(json)
    } catch {}
    if (isAdminPath && !decoded?.isAdmin) {
      return NextResponse.redirect(new URL('/admin/login', request.url))
    }
    return NextResponse.next()
  }
  
  // For admin paths without token (exclude public admin paths)
  if (isAdminPath && !isAdminPublic) {
    const token = request.cookies.get('auth_token')?.value
    if (!token) {
      return NextResponse.redirect(new URL('/admin/login', request.url))
    }
    const payloadPart = token.split('.')[1]
    let decoded: any = null
    try {
      const json = Buffer.from(payloadPart.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf-8')
      decoded = JSON.parse(json)
    } catch {}
    if (!decoded?.isAdmin) {
      return NextResponse.redirect(new URL('/admin/login', request.url))
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
}