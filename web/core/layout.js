import { requireThat } from './text.js'

const codes = [
  ['Backquote', ...Array.from('1234567890', n => 'Digit' + n), 'Minus', 'Equal'],
  [...letters('qwertyuiop'), 'BracketLeft', 'BracketRight', 'Backslash'],
  [...letters('asdfghjkl'), 'Semicolon', 'Quote'],
  [...letters('zxcvbnm'), 'Comma', 'Period', 'Slash']
]

function letters(row) {
  return Array.from(row, letter => 'Key' + letter.toUpperCase())
}

const qwerty = [
  ["`1234567890-=", '~!@#$%^&*()_+'],
  ['qwertyuiop[]\\', 'QWERTYUIOP{}|'],
  ["asdfghjkl;'", 'ASDFGHJKL:"'],
  ['zxcvbnm,./', 'ZXCVBNM<>?']
]
const dvorak = [
  ["`1234567890[]", '~!@#$%^&*(){}'],
  ["',.pyfgcrl/=\\", '"<>PYFGCRL?+|'],
  ['aoeuidhtns-', 'AOEUIDHTNS_'],
  [';qjkxbmwvz', ':QJKXBMWVZ']
]

function buildMap(rows) {
  const keys = new Map()
  rows.forEach(([lower, upper], row) => {
    requireThat(lower.length === codes[row].length && upper.length === lower.length, 'invalid_layout')
    for (const [index, code] of codes[row].entries()) {
      keys.set(lower[index], { code, shift: false })
      keys.set(upper[index], { code, shift: true })
    }
  })
  return keys
}

const maps = { qwerty: buildMap(qwerty), dvorak: buildMap(dvorak) }

export function fromPosition(code, shift, mirror, layout) {
  if (code === 'Space') return ' '
  if (code === 'Backspace') return code
  for (const key of (maps[layout] ?? maps.qwerty).keys()) {
    const spec = stroke(key, layout)
    if (spec.code === code && spec.shift === shift && Boolean(spec.mirror) === mirror) return key
  }
  return null
}

export function stroke(key, layout) {
  if (key === 'Backspace') return { key, layout, code: key, shift: false, kind: 'erase' }
  if (layout === 'touch') return { key, layout, code: 'Touch', shift: false, kind: 'touch' }
  if (key === ' ') return { key, layout, code: 'Space', shift: false, kind: 'key' }
  if (layout === 'left' || layout === 'right') {
    const physical = maps.qwerty.get(key)
    if (physical) {
      const row = codes.find(row => row.includes(physical.code))
      const index = row.indexOf(physical.code)
      const mirror = layout === 'left' ? index >= Math.ceil(row.length / 2) : index < Math.floor(row.length / 2)
      return {
        key, layout, kind: 'key', shift: physical.shift, mirror,
        code: mirror ? row[row.length - 1 - index] : physical.code
      }
    }
  }
  const spec = maps[layout]?.get(key)
  if (spec) return { key, layout, ...spec, kind: 'key' }
  return { key, layout, code: 'Unidentified', shift: false, kind: 'composition' }
}
