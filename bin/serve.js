import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'

const root = new URL('../web/', import.meta.url)
export function listen(port = 4173) {
  const server = createServer(async (req, res) => {
    if (req.headers.host !== '127.0.0.1:' + server.address().port) {
      res.writeHead(403).end()
      return
    }
    const path = req.url === '/' ? '/index.html' : req.url
    if (req.method !== 'GET' || !/^\/(?:[a-z]+\/)*[a-z]+\.(?:html|css|js)$/.test(path)) {
      res.writeHead(404).end()
      return
    }
    const type = { html: 'text/html', css: 'text/css', js: 'text/javascript' }[path.split('.').pop()]
    try {
      const body = await readFile(new URL(path.slice(1), root))
      res.writeHead(200, {
        'Content-Type': type + '; charset=utf-8',
        'Cache-Control': 'no-store',
        'Referrer-Policy': 'no-referrer',
        'Cross-Origin-Resource-Policy': 'same-origin',
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'self'; connect-src 'none'; frame-ancestors 'none'; form-action 'none'; base-uri 'none'"
      }).end(body)
    } catch {
      res.writeHead(404).end()
    }
  })
  server.maxConnections = 24
  server.requestTimeout = 10000
  return new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(port, '127.0.0.1', () => resolve(server))
  })
}

if (process.argv[1] === import.meta.filename) {
  const server = await listen()
  console.log('http://127.0.0.1:' + server.address().port)
}
