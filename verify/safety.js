import { ok, deepStrictEqual } from 'node:assert/strict'

const expected = {
  paste: 'blocked_transfer', hidden: 'out_of_order', reorder: 'unexpected_edit', duplicate: 'out_of_order',
  cancel: 'cancelled', selection: 'selection_changed', stale: 'stale_target', unsupported: 'unsupported_input',
  missing: 'missing_receipt', blocked: 'rejected_edit', focus: 'focus_lost'
}

export function checkProbes(rows) {
  deepStrictEqual(rows.map(row => row.kind), Object.keys(expected))
  for (const { kind, result, observed, leaked, retained, keys, edits } of rows) {
    ok(result.status === expected[kind], kind)
    ok(result.received === 1 && result.accepted === 1 && result.correct === 1 && !result.exact)
    ok(result.sent === (['missing', 'blocked', 'selection', 'stale'].includes(kind) ? 2 : 1))
    ok(retained === 1 && leaked === false && keys >= 1 && edits === 1)
    ok(observed[0].type === 'keydown' && observed[1].type === 'keydown' && observed[2].type === 'beforeinput' && observed[3].type === 'input')
    ok(observed.every((event, index) => !index || event.time >= observed[index - 1].time))
    if (kind === 'paste' || kind === 'hidden' || kind === 'cancel') ok(observed.at(-1).prevented)
    if (kind === 'focus') ok(observed.at(-1).type === 'blur')
  }
}
