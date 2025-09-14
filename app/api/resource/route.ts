import { NextResponse } from 'next/server'
import axios from 'axios'
import mime from 'mime-types'

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const url = searchParams.get('url')
    if (!url) return NextResponse.json({ error: 'URL parameter is required' }, { status: 400 })

    const response = await axios.get(url, {
      responseType: 'arraybuffer',
      timeout: 10000,
      headers: { 'User-Agent': 'Mozilla/5.0' }
    })

    const contentType = response.headers['content-type'] || (mime.lookup(url) || 'application/octet-stream')
    return new NextResponse(response.data, {
      headers: {
        'Content-Type': String(contentType),
        'Cache-Control': 'public, max-age=3600',
        'X-Proxy-Source': url
      }
    })
  } catch (err: any) {
    return NextResponse.json({ error: 'Failed to proxy resource', message: err.message }, { status: 500 })
  }
}


