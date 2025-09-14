import axios from 'axios'
import * as cheerio from 'cheerio'

export class HTMLProxy {
  private userAgent: string

  constructor() {
    this.userAgent = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
  }

  async fetchHTML(url: string): Promise<string> {
    try {
      const response = await axios.get(url, {
        headers: {
          'User-Agent': this.userAgent,
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.5',
          'Accept-Encoding': 'gzip, deflate',
          'Connection': 'keep-alive',
        },
        timeout: 15000,
        maxRedirects: 5,
        validateStatus: (status) => status < 500 // Allow 4xx errors but not 5xx
      })
      
      if (response.status >= 400) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }
      
      return response.data
    } catch (error: any) {
      if (error.response) {
        // Server responded with error status
        throw new Error(`Failed to fetch ${url}: HTTP ${error.response.status} - ${error.response.statusText}`)
      } else if (error.request) {
        // Request was made but no response received
        throw new Error(`Failed to fetch ${url}: No response received (timeout or network error)`)
      } else {
        // Something else happened
        throw new Error(`Failed to fetch ${url}: ${error.message}`)
      }
    }
  }

  private resolveUrl(baseUrl: string, relativeUrl: string): string {
    try {
      if (relativeUrl.startsWith('//')) return new URL(relativeUrl, baseUrl).href
      if (relativeUrl.startsWith('/')) return new URL(relativeUrl, baseUrl).href
      if (relativeUrl.startsWith('http://') || relativeUrl.startsWith('https://')) return relativeUrl
      if (relativeUrl.startsWith('data:') || relativeUrl.startsWith('javascript:') || relativeUrl.startsWith('mailto:')) return relativeUrl
      return new URL(relativeUrl, baseUrl).href
    } catch {
      return relativeUrl
    }
  }

  processHTML(html: string, baseUrl: string): string {
    const $ = cheerio.load(html)

    $('meta[http-equiv="Content-Security-Policy"]').remove()
    $('meta[http-equiv="content-security-policy"]').remove()
    $('script').each((_, el) => {
      const s = $(el)
      if (s.attr('nonce')) s.removeAttr('nonce')
    })

    $('a[href]').each((_, el) => {
      const href = $(el).attr('href')
      if (href) $(el).attr('href', this.resolveUrl(baseUrl, href))
    })
    $('img[src]').each((_, el) => {
      const src = $(el).attr('src')
      if (src) $(el).attr('src', this.resolveUrl(baseUrl, src))
    })
    $('img[srcset]').each((_, el) => {
      const srcset = $(el).attr('srcset')
      if (srcset) {
        const newSrcset = srcset.split(',').map(entry => {
          const [url, descriptor] = entry.trim().split(' ')
          return `${this.resolveUrl(baseUrl, url)}${descriptor ? ' ' + descriptor : ''}`
        }).join(', ')
        $(el).attr('srcset', newSrcset)
      }
    })
    $('link[href]').each((_, el) => {
      const href = $(el).attr('href')
      if (href) $(el).attr('href', this.resolveUrl(baseUrl, href))
    })
    $('script[src]').each((_, el) => {
      const src = $(el).attr('src')
      if (src) $(el).attr('src', this.resolveUrl(baseUrl, src))
    })
    $('iframe[src]').each((_, el) => {
      const src = $(el).attr('src')
      if (src) $(el).attr('src', this.resolveUrl(baseUrl, src))
    })
    $('form[action]').each((_, el) => {
      const action = $(el).attr('action')
      if (action) $(el).attr('action', this.resolveUrl(baseUrl, action))
    })
    $('style').each((_, el) => {
      let css = $(el).html() || ''
      css = this.processCSS(css, baseUrl)
      $(el).html(css)
    })
    $('[style]').each((_, el) => {
      const style = $(el).attr('style')
      if (style) $(el).attr('style', this.processCSS(style, baseUrl))
    })

    // Remove any base tag to prevent URL resolution issues
    $('base').remove()
    
    // Add CSP that allows everything including base-uri
    $('head').prepend(`
      <meta http-equiv="Content-Security-Policy" content="
        default-src * 'unsafe-inline' 'unsafe-eval' data: blob:;
        script-src * 'unsafe-inline' 'unsafe-eval';
        style-src * 'unsafe-inline';
        img-src * data: blob:;
        font-src * data:;
        connect-src *;
        media-src *;
        object-src *;
        child-src *;
        frame-src *;
        worker-src *;
        manifest-src *;
        form-action *;
        base-uri *;
      ">
    `)
    
    // Add a base tag that points to our server, not the external site
    $('head').prepend(`<base href="/">`)

    return $.html()
  }

  private processCSS(css: string, baseUrl: string): string {
    return css.replace(/url\(['"]?([^'"\)]+)['"]?\)/g, (_m, url) => {
      const resolvedUrl = this.resolveUrl(baseUrl, url)
      return `url('${resolvedUrl}')`
    })
  }
}


