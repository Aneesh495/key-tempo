import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'

function cli(command, input) {
  const result = spawnSync(process.execPath, ['bin/tempo.js', ...command], { input, encoding: 'utf8' })
  return { status: result.status, output: result.stdout || result.stderr }
}

test('CLI rejects incompatible input without echoing the supplied text', () => {
  const text = 'Private café'
  for (const options of [{ version: 3 }, { mode: 'copy' }, { layout: 'other' }, null]) {
    const reply = cli(['demo', '--stdin'], JSON.stringify({ text, options }))
    assert.equal(reply.status, 1)
    assert.ok(!reply.output.includes(text))
  }
  assert.equal(cli(['rights']).status, 0)
  assert.equal(JSON.parse(cli(['rights']).output).approved, 0)
})

test('CLI accepts an unknown passage from standard input and prints only counts', () => {
  const text = 'Nueva estación, mañana.'
  const reply = cli(['demo', '--stdin'], JSON.stringify({ text, options: { speed: 1200, layout: 'dvorak' } }))
  assert.equal(reply.status, 0)
  assert.equal(JSON.parse(reply.output).exact, true)
  assert.ok(!reply.output.includes(text))
})
