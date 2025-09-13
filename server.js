const express = require('express');
const axios = require('axios');
const cheerio = require('cheerio');
const cors = require('cors');
const helmet = require('helmet');
const mime = require('mime-types');
const { URL } = require('url');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

// HTML Proxy Service
class HTMLProxy {
  constructor() {
    this.userAgent = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36';
  }

  async fetchHTML(url) {
    try {
      const response = await axios.get(url, {
        headers: {
          'User-Agent': this.userAgent,
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.5',
          'Accept-Encoding': 'gzip, deflate',
          'Connection': 'keep-alive',
        },
        timeout: 10000,
        maxRedirects: 5,
        validateStatus: (status) => status < 400
      });
      return response.data;
    } catch (error) {
      throw new Error(`Failed to fetch HTML: ${error.message}`);
    }
  }

  resolveUrl(baseUrl, relativeUrl) {
    try {
      // Handle different types of URLs
      if (relativeUrl.startsWith('//')) {
        return new URL(relativeUrl, baseUrl).href;
      }
      if (relativeUrl.startsWith('/')) {
        return new URL(relativeUrl, baseUrl).href;
      }
      if (relativeUrl.startsWith('http://') || relativeUrl.startsWith('https://')) {
        return relativeUrl;
      }
      if (relativeUrl.startsWith('data:') || relativeUrl.startsWith('javascript:') || relativeUrl.startsWith('mailto:')) {
        return relativeUrl;
      }
      // Relative URL
      return new URL(relativeUrl, baseUrl).href;
    } catch (error) {
      console.warn(`Failed to resolve URL: ${relativeUrl}`, error.message);
      return relativeUrl;
    }
  }

  processHTML(html, baseUrl) {
    const $ = cheerio.load(html);
    const baseUrlObj = new URL(baseUrl);

    // Remove or modify Content Security Policy meta tags
    $('meta[http-equiv="Content-Security-Policy"]').remove();
    $('meta[http-equiv="content-security-policy"]').remove();
    
    // Remove CSP headers from script tags
    $('script').each((i, element) => {
      const script = $(element);
      if (script.attr('nonce')) {
        script.removeAttr('nonce');
      }
    });

    // Process all links
    $('a[href]').each((i, element) => {
      const href = $(element).attr('href');
      if (href) {
        $(element).attr('href', this.resolveUrl(baseUrl, href));
      }
    });

    // Process all images
    $('img[src]').each((i, element) => {
      const src = $(element).attr('src');
      if (src) {
        $(element).attr('src', this.resolveUrl(baseUrl, src));
      }
    });

    // Process srcset attributes
    $('img[srcset]').each((i, element) => {
      const srcset = $(element).attr('srcset');
      if (srcset) {
        const newSrcset = srcset.split(',').map(entry => {
          const [url, descriptor] = entry.trim().split(' ');
          return `${this.resolveUrl(baseUrl, url)}${descriptor ? ' ' + descriptor : ''}`;
        }).join(', ');
        $(element).attr('srcset', newSrcset);
      }
    });

    // Process CSS links
    $('link[href]').each((i, element) => {
      const href = $(element).attr('href');
      if (href) {
        $(element).attr('href', this.resolveUrl(baseUrl, href));
      }
    });

    // Process script sources
    $('script[src]').each((i, element) => {
      const src = $(element).attr('src');
      if (src) {
        $(element).attr('src', this.resolveUrl(baseUrl, src));
      }
    });

    // Process iframe sources
    $('iframe[src]').each((i, element) => {
      const src = $(element).attr('src');
      if (src) {
        $(element).attr('src', this.resolveUrl(baseUrl, src));
      }
    });

    // Process form actions
    $('form[action]').each((i, element) => {
      const action = $(element).attr('action');
      if (action) {
        $(element).attr('action', this.resolveUrl(baseUrl, action));
      }
    });

    // Process CSS @import and url() references
    $('style').each((i, element) => {
      let css = $(element).html();
      css = this.processCSS(css, baseUrl);
      $(element).html(css);
    });

    // Process inline styles
    $('[style]').each((i, element) => {
      const style = $(element).attr('style');
      if (style) {
        $(element).attr('style', this.processCSS(style, baseUrl));
      }
    });

    // Update base tag or add one
    $('base').remove();
    $('head').prepend(`<base href="${baseUrl}">`);

    // Add a permissive CSP meta tag to allow all resources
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
    `);

    return $.html();
  }

  processCSS(css, baseUrl) {
    // Process url() references in CSS
    return css.replace(/url\(['"]?([^'")]+)['"]?\)/g, (match, url) => {
      const resolvedUrl = this.resolveUrl(baseUrl, url);
      return `url('${resolvedUrl}')`;
    });
  }

  async proxyResource(url) {
    try {
      const response = await axios.get(url, {
        headers: {
          'User-Agent': this.userAgent,
        },
        timeout: 10000,
        responseType: 'arraybuffer'
      });

      return {
        data: response.data,
        contentType: response.headers['content-type'] || mime.lookup(url) || 'application/octet-stream',
        status: response.status
      };
    } catch (error) {
      throw new Error(`Failed to proxy resource: ${error.message}`);
    }
  }
}

const proxy = new HTMLProxy();

// Main proxy endpoint
app.get('/proxy', async (req, res) => {
  try {
    const { url } = req.query;
    
    if (!url) {
      return res.status(400).json({ error: 'URL parameter is required' });
    }

    // Validate URL
    try {
      new URL(url);
    } catch (error) {
      return res.status(400).json({ error: 'Invalid URL format' });
    }

    console.log(`Proxying URL: ${url}`);
    
    // Fetch and process HTML
    const html = await proxy.fetchHTML(url);
    const processedHTML = proxy.processHTML(html, url);

    // Set appropriate headers
    res.set({
      'Content-Type': 'text/html; charset=utf-8',
      'X-Proxy-Source': url,
      'X-Frame-Options': 'SAMEORIGIN',
      // Remove CSP headers that might block resources
      'Content-Security-Policy': "default-src * 'unsafe-inline' 'unsafe-eval' data: blob:; script-src * 'unsafe-inline' 'unsafe-eval'; style-src * 'unsafe-inline'; img-src * data: blob:; font-src * data:; connect-src *; media-src *; object-src *; child-src *; frame-src *; worker-src *; manifest-src *; form-action *; base-uri *;",
      'X-Content-Security-Policy': "default-src * 'unsafe-inline' 'unsafe-eval' data: blob:; script-src * 'unsafe-inline' 'unsafe-eval'; style-src * 'unsafe-inline'; img-src * data: blob:; font-src * data:; connect-src *; media-src *; object-src *; child-src *; frame-src *; worker-src *; manifest-src *; form-action *; base-uri *;",
      'X-WebKit-CSP': "default-src * 'unsafe-inline' 'unsafe-eval' data: blob:; script-src * 'unsafe-inline' 'unsafe-eval'; style-src * 'unsafe-inline'; img-src * data: blob:; font-src * data:; connect-src *; media-src *; object-src *; child-src *; frame-src *; worker-src *; manifest-src *; form-action *; base-uri *;"
    });

    res.send(processedHTML);
  } catch (error) {
    console.error('Proxy error:', error.message);
    res.status(500).json({ 
      error: 'Failed to proxy content',
      message: error.message 
    });
  }
});

// Resource proxy endpoint for CSS, JS, images, etc.
app.get('/resource', async (req, res) => {
  try {
    const { url } = req.query;
    
    if (!url) {
      return res.status(400).json({ error: 'URL parameter is required' });
    }

    console.log(`Proxying resource: ${url}`);
    
    const resource = await proxy.proxyResource(url);
    
    res.set({
      'Content-Type': resource.contentType,
      'X-Proxy-Source': url,
      'Cache-Control': 'public, max-age=3600'
    });

    res.send(resource.data);
  } catch (error) {
    console.error('Resource proxy error:', error.message);
    res.status(500).json({ 
      error: 'Failed to proxy resource',
      message: error.message 
    });
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Error handling middleware
app.use((error, req, res, next) => {
  console.error('Unhandled error:', error);
  res.status(500).json({ 
    error: 'Internal server error',
    message: error.message 
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

app.listen(PORT, () => {
  console.log(`HTML Proxy server running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
  console.log(`Proxy endpoint: http://localhost:${PORT}/proxy?url=<target-url>`);
  console.log(`Resource endpoint: http://localhost:${PORT}/resource?url=<resource-url>`);
});

module.exports = app;
