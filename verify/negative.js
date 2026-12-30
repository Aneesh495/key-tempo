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
  unobserved_text: row => { row.events[0].pair.edit.value += 'x' },
  fabricated_keyboard: row => { row.events[0].pair.key.code = 'KeyX' },
  delayed_edit: row => { row.events[0].pair.edit.time -= 5 },
  forged_trust: row => { row.events[0].pair.key.trusted = false },
  reversed_sender: row => { row.schedule[0].returned = row.schedule[0].sent - 1 }
}

export function negative(bundle, revision) {
  verify(bundle, revision)
  const lines = bundle.data['events.jsonl'].trimEnd().split('\n')
  const targets = new Map(lines.map((line, index) => [JSON.parse(line).id, index]))
  const cases = { missing_stop: 'held-out', false_success: 'held-out',
    forged_trust: 'keyboard-600-0', reversed_sender: 'keyboard-600-0' }
  const rejects = []
  for (const [name, mutate] of Object.entries(faults)) {
    const rows = lines.slice()
    const position = cases[name] ? targets.get(cases[name]) : 0
    ok(Number.isInteger(position))
    const row = JSON.parse(rows[position])
    mutate(row)
    rows[position] = JSON.stringify(row)
    const data = { ...bundle.data, 'events.jsonl': rows.join('\n') + '\n' }
    const manifest = hashes(data)
    ok(manifest['events.jsonl'] !== bundle.manifest['events.jsonl'])
    try {
      verify({ data, manifest }, revision)
    } catch (error) {
      ok(error.code === 'ERR_ASSERTION', 'untyped_rejection:' + name)
      rejects.push({ name, reason: error.code })
      continue
    }
    throw Error('false_acceptance:' + name)
  }
  return rejects
}
