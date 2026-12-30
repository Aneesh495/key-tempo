import { deepStrictEqual, ok } from 'node:assert/strict'

const physical = [
  'Backquote Digit1 Digit2 Digit3 Digit4 Digit5 Digit6 Digit7 Digit8 Digit9 Digit0 Minus Equal',
  'KeyQ KeyW KeyE KeyR KeyT KeyY KeyU KeyI KeyO KeyP BracketLeft BracketRight Backslash',
  'KeyA KeyS KeyD KeyF KeyG KeyH KeyJ KeyK KeyL Semicolon Quote',
  'KeyZ KeyX KeyC KeyV KeyB KeyN KeyM Comma Period Slash'
].map(row => row.split(' '))
const alphabet = {
  qwerty: [
    ["`1234567890-=", '~!@#$%^&*()_+'],
    ['qwertyuiop[]\\', 'QWERTYUIOP{}|'],
    ["asdfghjkl;'", 'ASDFGHJKL:"'],
    ['zxcvbnm,./', 'ZXCVBNM<>?']
  ],
  dvorak: [
    ["`1234567890[]", '~!@#$%^&*(){}'],
    ["',.pyfgcrl/=\\", '"<>PYFGCRL?+|'],
    ['aoeuidhtns-', 'AOEUIDHTNS_'],
    [';qjkxbmwvz', ':QJKXBMWVZ']
  ]
}

export function decode(key, layout) {
  if (key.code === 'Backspace') return 'Backspace'
  if (layout === 'touch') {
    ok(key.code === 'Touch' && key.kind === 'touch' && !key.shift && !key.mirror)
    return key.key
  }
  if (key.code === 'Unidentified') {
    ok(key.kind === 'composition' && !key.shift && !key.mirror && !/^[ -~]$/.test(key.key))
    return key.key
  }
  ok(key.kind === 'key')
  if (key.code === 'Space') {
    ok(!key.shift && !key.mirror)
    return ' '
  }
  const row = physical.findIndex(codes => codes.includes(key.code))
  ok(row >= 0)
  const slots = physical[row]
  let index = slots.indexOf(key.code)
  if (layout === 'left' || layout === 'right') {
    if (key.mirror) index = slots.length - index - 1
    const far = layout === 'left' ? index >= Math.ceil(slots.length / 2) : index < Math.floor(slots.length / 2)
    ok(far === key.mirror)
  } else ok(!key.mirror)
  return (alphabet[layout] ?? alphabet.qwerty)[row][Number(key.shift)][index]
}

function generator(seed) {
  let state = seed >>> 0
  return () => {
    state = (state ^ (state << 13)) >>> 0
    state ^= state >>> 17
    state = (state ^ (state << 5)) >>> 0
    return state / 2 ** 32
  }
}

export function verifyIntent(spec, events, cells) {
  const { options } = spec
  const slots = Array.from(cells.keys())
  const random = generator(options.seed)
  const wrong = new Set()
  for (let remaining = Math.round(cells.length * (100 - options.accuracy) / 100); remaining; remaining--) {
    const i = wrong.size
    const pos = i + Math.floor(random() * (slots.length - i))
    wrong.add(slots[pos])
    slots[pos] = slots[i]
  }
  let cursor = 0
  let start = 0
  let dirty = false
  function expect(position, key, reason, layout) {
    if (cursor >= events.length && spec.focusAfter === cursor) return
    const action = events[cursor++].action
    deepStrictEqual([action.position, action.key, action.reason, action.layout], [position, key, reason, layout])
  }
  cells.forEach((expected, i) => {
    const layout = spec.changes.findLast(change => change.at <= i)?.layout ?? options.layout
    const miss = wrong.has(i)
    expect(i, miss ? (expected === 'x' ? 'z' : 'x') : expected, miss ? 'mistake' : 'initial', layout)
    if (miss) dirty = true
    const last = i === cells.length - 1 || expected === ' '
    if (dirty && (options.correction === 'immediate' || (last && options.correction === 'word'))) {
      const from = options.correction === 'word' ? start : i
      for (let j = i; j >= from; j--) expect(j, 'Backspace', 'undo', layout)
      for (let j = from; j <= i; j++) expect(j, cells[j], 'repair', layout)
      dirty = false
    }
    if (last) start = i + 1
  })
  ok(cursor === events.length)
}

export function checkSchedule(spec, row) {
  const { options } = spec
  const rng = generator((options.seed ^ 0x23af891b) || 1)
  let due = row.result.start
  for (const [index, event] of row.events.entries()) {
    const { timing, pair } = event
    ok(pair?.key && pair.edit && timing, 'missing_receipt')
    if (spec.surface === 'trusted') {
      const step = row.schedule[index]
      const expected = spec.fast ? (index ? row.schedule[index - 1].returned : 0) : (index + 1) * 12000 / options.speed
      ok(Math.abs(step.due - expected) < 0.001)
      ok(step.sent >= step.due && step.returned >= step.sent)
      ok(index === 0 || step.sent >= row.schedule[index - 1].returned)
      ok(pair.key.time - row.origin >= step.sent - 2)
      ok(pair.edit.time - row.origin <= step.returned + row.setupMs + 2)
      due = pair.key.time
    } else if (spec.fast) {
      due = index ? row.events[index - 1].pair.edit.time : row.result.start
    } else {
      const prev = row.events[index - 1]?.pair.key.key
      const key = pair.key.key
      const stretch = /[.!?,;:]/.test(prev) ? options.slowdown : 1
      const composed = key.length > 1 && key !== 'Backspace' ? options.slowdown : 1
      const burst = index % options.burst ? 0.4 : 0.4 + 0.6 * options.burst
      const jitter = 1 + (rng() * 2 - 1) * options.jitter / 100
      due += 12000 / options.speed * burst * jitter * stretch * composed
    }
    ok(Math.abs(timing.due - due) < 0.001, 'fake_delay')
    ok(timing.sent >= timing.due && timing.sent - timing.due < 2000)
    ok(timing.applied - timing.sent <= 2000, 'stale_receipt')
    ok(timing.sent >= (index ? row.events[index - 1].pair.edit.time : row.result.start))
    ok(timing.sent <= pair.key.time && timing.received === pair.key.time && timing.applied === pair.edit.time)
  }
}
