import { deepStrictEqual, ok } from 'node:assert/strict'
import { decode, verifyIntent, checkSchedule } from './oracle.js'

const segmenter = new Intl.Segmenter('en', { granularity: 'grapheme' })
const graphemes = text => [...segmenter.segment(text)].map(item => item.segment)

export function replay(spec, row) {
  const { result, iteration, events } = row
  const optional = spec.surface === 'appkit' ? ['clock'] : spec.surface === 'trusted' ? ['schedule', 'origin', 'setupMs'] : []
  if (spec.focusAfter) optional.push('stopReceipts')
  deepStrictEqual(Object.keys(row).sort(), ['id', 'iteration', 'result', 'events', 'value', ...optional].sort())
  const target = graphemes(spec.text)
  const trusted = spec.surface === 'trusted'
  ok(row.id === spec.id && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(iteration))
  ok(events.length > 0 && events.length <= 1536)
  ok(result.status === (spec.focusAfter ? 'focus_lost' : 'complete'))
  if (spec.focusAfter) {
    ok(events.length === spec.focusAfter && row.stopReceipts.length === 1)
    const receipt = row.stopReceipts[0]
    ok(receipt.count === events.length)
    if (spec.surface === 'appkit') {
      ok(receipt.type === 'resignFirstResponder' && receipt.keys === events.length && receipt.iteration === iteration)
      ok(receipt.start >= events.at(-1).pair.exchange.end && receipt.end <= result.end)
    } else {
      ok(receipt.type === 'blur' && receipt.trusted)
      ok(receipt.time >= result.end && receipt.time - result.end <= 2000)
    }
  }
  ok(result.start >= 0 && result.end >= events.at(-1).pair.edit.time)
  if (trusted) {
    ok(row.schedule.length === events.length && row.origin === result.start)
    ok(row.setupMs > 0 && row.setupMs < 2000)
  }
  else verifyIntent(spec, events, target)
  checkSchedule(spec, row)
  let lower, upper
  if (spec.surface === 'appkit') {
    ok(row.clock.length === 9)
    let previous = 0
    for (const { start, native, end } of row.clock) {
      ok(start >= previous && end >= start && end <= result.start && Number.isFinite(native))
      previous = end
    }
    lower = Math.max(...row.clock.map(sample => sample.start - sample.native))
    upper = Math.min(...row.clock.map(sample => sample.end - sample.native))
    ok(upper >= lower && upper - lower < 200)
    if (spec.focusAfter) {
      const stop = row.stopReceipts[0]
      ok(stop.time >= events.at(-1).pair.edit.nativeTime)
      ok(stop.time + upper >= stop.start && stop.time + lower <= stop.end)
    }
  }
  let accepted = 0, mistakes = 0, erased = 0, initial = 0, first = 0
  const buffer = []
  for (const [index, { action, pair }] of events.entries()) {
    const { key, edit } = pair
    ok(key && edit, 'missing_receipt')
    ok(typeof key.shift === 'boolean' && typeof key.mirror === 'boolean')
    ok(!action || (action.code === key.code && action.kind === key.kind && action.shift === key.shift &&
      Boolean(action.mirror) === key.mirror))
    for (const event of [key, edit]) {
      ok(event.iteration === iteration && index === event.index && event.trusted === trusted)
      ok(Number.isFinite(event.time))
      if (spec.surface === 'appkit') {
        ok(event.time === event.nativeTime + pair.exchange.offset)
      }
    }
    if (spec.surface === 'appkit') {
      const { start, end, offset } = pair.exchange
      const low = Math.max(lower, start - key.nativeTime)
      const high = Math.min(upper, end - edit.nativeTime)
      ok(low <= high && offset === (low + high) / 2)
      ok(start >= events[index].timing.sent && start <= key.time && edit.time <= end && end <= result.end)
      ok(end - start <= 2000 && (!index || start >= events[index - 1].pair.exchange.end))
    }
    ok(key.time <= edit.time)
    if (spec.surface !== 'appkit') ok(edit.before >= key.time && edit.before <= edit.time)
    const char = decode(key, action?.layout ?? spec.options.layout)
    ok(char === key.key && (trusted ? !action : action.key === char))
    if (char === 'Backspace') {
      ok(key.kind === 'erase' && !key.shift && !key.mirror)
      ok(edit.type === 'deleteContentBackward' && buffer.length > 0 && edit.data == null)
      buffer.pop()
      erased++
    } else {
      ok(edit.type === 'insertText' && char === edit.data && graphemes(char).length === 1)
      const correct = char === target[buffer.length]
      if (!correct) mistakes++
      if (action?.reason !== 'repair') {
        initial++
        if (correct) first++
      }
      buffer.push(char)
      accepted++
    }
    ok(buffer.join('') === edit.value && graphemes(edit.value).length === buffer.length)
  }
  const value = buffer.join('')
  ok(row.value === value)
  const correct = buffer.reduce((n, cell, i) => n + Number(cell === target[i]), 0)
  const elapsed = events.at(-1).pair.edit.time - result.start
  ok(elapsed > 0 || (spec.fast && elapsed === 0))
  const scale = elapsed > 0 ? 12000 / elapsed : 0
  deepStrictEqual(result, {
    status: spec.focusAfter ? 'focus_lost' : 'complete', start: result.start, end: result.end,
    elapsed, belowResolution: elapsed === 0, accepted, mistakes, erased, correct, firstAccuracy: first / initial,
    accuracy: correct / Math.max(buffer.length, target.length), exact: value === spec.text,
    rawWpm: accepted * scale, wpm: correct * scale, sent: events.length, received: events.length
  })
  return { ...result, initial, first, target: target.length }
}
