import { ok } from 'node:assert/strict'
import { verify, hashes } from './bundle.js'

const faults = {
  missing_receipt: row => { delete row.events[0].pair.edit },
  hidden_paste: row => { row.events[0].pair.edit.type = 'insertFromPaste' },
  stale_iteration: row => { row.events[0].pair.key.iteration = '00000000-0000-0000-0000-000000000000' },
  fake_delay: row => { row.events[0].timing.due += 1 },
  fabricated_wpm: row => { row.result.wpm *= 2 },
  missing_stop: row => { row.stopReceipts = [] },
  false_success: row => { row.result.exact = true; row.result.status = 'complete' },
  swapped_receipts: row => { row.events.reverse() },
  missing_modifier: row => { row.events[0].pair.key.shift = false },
  unobserved_text: row => { row.events[0].pair.edit.value += 'x' }
}

export function negative(bundle, revision) {
  verify(bundle, revision)
  const lines = bundle.data['events.jsonl'].trimEnd().split('\n')
  const index = lines.findIndex(line => JSON.parse(line).id === 'held-out')
  ok(index >= 0)
  const rejects = []
  for (const [name, mutate] of Object.entries(faults)) {
    const rows = lines.slice()
    const row = JSON.parse(rows[index])
    mutate(row)
    rows[index] = JSON.stringify(row)
    const data = { ...bundle.data, 'events.jsonl': rows.join('\n') + '\n' }
    const manifest = hashes(data)
    ok(manifest['events.jsonl'] !== bundle.manifest['events.jsonl'])
    try {
      verify({ data, manifest }, revision)
    } catch (error) {
      rejects.push({ name, reason: error.code ?? error.name })
      continue
    }
    throw Error('false_acceptance:' + name)
  }
  return rejects
}
