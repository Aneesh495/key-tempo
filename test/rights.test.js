import test from 'node:test'
import assert from 'node:assert/strict'
import { capability, report } from '../lab/rights.js'

test('claims of authorization cannot activate a target adapter', () => {
  for (const edition of report().editions) {
    for (const mode of report().modes) {
      const request = { provider: 'typingclub', edition, mode, version: 'v1', environment: 'test',
        lesson: 'sample', input: 'keyboard', scoring: 'local', evidence: 'denied', grant: 'claimed' }
      assert.throws(() => capability(request), { code: 'permission_unverified' })
      assert.throws(() => capability({ ...request, lesson: null }), { code: 'incomplete_scope' })
    }
  }
})
