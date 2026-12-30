import test from 'node:test'
import assert from 'node:assert/strict'
import { listen } from '../bin/serve.js'

test('the loopback server serves only lab assets and refuses uploads', async () => {
  const server = await listen(0)
  try {
    const origin = 'http://127.0.0.1:' + server.address().port
    const res = await fetch(origin)
    assert.equal(res.status, 200)
    assert.match(res.headers.get('content-security-policy'), /connect-src 'none'/)
    assert.equal(res.headers.get('cross-origin-resource-policy'), 'same-origin')
    for (const path of ['/package.json', '/evidence/out.json', '/%2e%2e%2fsecrets.js', '/source.js?text=private']) {
      assert.equal((await fetch(origin + path)).status, 404)
    }
    assert.equal((await fetch(origin, { method: 'POST', body: 'test' })).status, 404)
  } finally {
    server.close()
  }
})
