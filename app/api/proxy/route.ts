import { NextResponse } from 'next/server'
import { HTMLProxy } from '@/lib/htmlProxy'

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const url = searchParams.get('url')
    if (!url) return NextResponse.json({ error: 'URL parameter is required' }, { status: 400 })

    const proxy = new HTMLProxy()
    const html = await proxy.fetchHTML(url)
    const processed = proxy.processHTML(html, url)

    return new NextResponse(processed, {
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'X-Proxy-Source': url,
        'X-Frame-Options': 'SAMEORIGIN',
        'Content-Security-Policy': "default-src * 'unsafe-inline' 'unsafe-eval' data: blob:; script-src * 'unsafe-inline' 'unsafe-eval'; style-src * 'unsafe-inline'; img-src * data: blob:; font-src * data:; connect-src *; media-src *; object-src *; child-src *; frame-src *; worker-src *; manifest-src *; form-action *; base-uri *;"
      }
    })
  } catch (err: any) {
    return NextResponse.json({ error: 'Failed to proxy content', message: err.message }, { status: 500 })
  }
}


