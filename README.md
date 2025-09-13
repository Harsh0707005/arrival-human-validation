# HTML Proxy Server

A Node.js proxy server that fetches third-party websites and resolves all relative URLs to absolute URLs, allowing you to render external websites with proper resource loading.

## Features

- **HTML Fetching**: Fetches HTML content from any URL
- **URL Resolution**: Converts all relative URLs to absolute URLs
- **Resource Proxying**: Proxies CSS, JS, images, and other resources
- **CSS Processing**: Handles `url()` references in CSS and inline styles
- **Comprehensive URL Handling**: Supports various URL formats (relative, absolute, protocol-relative)
- **Error Handling**: Robust error handling and logging
- **CORS Support**: Built-in CORS support for cross-origin requests
- **Security**: Uses Helmet.js for security headers

## Installation

1. Install dependencies:
```bash
npm install
```

2. Start the server:
```bash
npm start
```

For development with auto-restart:
```bash
npm run dev
```

## Usage

### Basic Proxy

To proxy a website, make a GET request to:
```
http://localhost:3000/proxy?url=<target-url>
```

Example:
```
http://localhost:3000/proxy?url=https://example.com
```

### Resource Proxy

To proxy individual resources (CSS, JS, images), use:
```
http://localhost:3000/resource?url=<resource-url>
```

Example:
```
http://localhost:3000/resource?url=https://example.com/style.css
```

### Health Check

Check if the server is running:
```
http://localhost:3000/health
```

## How It Works

1. **HTML Fetching**: The server fetches the target HTML using axios with proper headers
2. **HTML Parsing**: Uses Cheerio to parse and manipulate the HTML DOM
3. **URL Resolution**: Converts all relative URLs to absolute URLs using the base URL
4. **Resource Processing**: Handles various resource types:
   - Links (`<a href>`)
   - Images (`<img src>`, `srcset`)
   - Stylesheets (`<link href>`)
   - Scripts (`<script src>`)
   - Forms (`<form action>`)
   - Iframes (`<iframe src>`)
   - CSS `url()` references
   - Inline styles

## Supported URL Types

- **Absolute URLs**: `https://example.com/path` (unchanged)
- **Protocol-relative**: `//example.com/path` (resolved to current protocol)
- **Root-relative**: `/path` (resolved to base domain)
- **Relative**: `path` or `./path` (resolved relative to current path)
- **Data URLs**: `data:image/png;base64,...` (unchanged)
- **JavaScript URLs**: `javascript:void(0)` (unchanged)
- **Mailto URLs**: `mailto:user@example.com` (unchanged)

## API Endpoints

### GET /proxy
Proxies a complete HTML page.

**Query Parameters:**
- `url` (required): The URL to proxy

**Response:**
- Content-Type: `text/html; charset=utf-8`
- Headers: `X-Proxy-Source`, `X-Frame-Options`

### GET /resource
Proxies individual resources (CSS, JS, images, etc.).

**Query Parameters:**
- `url` (required): The resource URL to proxy

**Response:**
- Content-Type: Based on resource type
- Headers: `X-Proxy-Source`, `Cache-Control`

### GET /health
Health check endpoint.

**Response:**
```json
{
  "status": "OK",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

## Error Handling

The server includes comprehensive error handling:

- **400 Bad Request**: Missing or invalid URL parameter
- **500 Internal Server Error**: Failed to fetch or process content
- **Timeout**: 10-second timeout for requests
- **Redirects**: Follows up to 5 redirects

## Security Features

- **Helmet.js**: Security headers
- **CORS**: Cross-origin resource sharing
- **Input Validation**: URL validation
- **Error Sanitization**: Safe error messages

## Example Usage

### JavaScript/Fetch
```javascript
// Proxy a website
const response = await fetch('http://localhost:3000/proxy?url=https://example.com');
const html = await response.text();
document.body.innerHTML = html;
```

### cURL
```bash
# Proxy a website
curl "http://localhost:3000/proxy?url=https://example.com"

# Proxy a resource
curl "http://localhost:3000/resource?url=https://example.com/style.css"
```

### HTML iframe
```html
<iframe src="http://localhost:3000/proxy?url=https://example.com" 
        width="100%" 
        height="600">
</iframe>
```

## Configuration

The server can be configured using environment variables:

- `PORT`: Server port (default: 3000)

## Dependencies

- **express**: Web framework
- **axios**: HTTP client for fetching content
- **cheerio**: Server-side jQuery implementation for HTML parsing
- **cors**: CORS middleware
- **helmet**: Security middleware
- **mime-types**: MIME type detection

## License

MIT
