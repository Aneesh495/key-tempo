import { config } from './config.js'
import { stroke } from './layout.js'
import { random } from './passages.js'
import { passage, requireThat } from './text.js'

function mistakes(length, settings) {
  const count = Math.round(length * (100 - settings.accuracy) / 100)
  const next = random(settings.seed)
  const indexes = Array.from({ length }, (_, index) => index)
  for (let i = 0; i < count; i++) {
    const j = i + Math.floor(next() * (length - i))
    ;[indexes[i], indexes[j]] = [indexes[j], indexes[i]]
  }
  return new Set(indexes.slice(0, count))
}

export function plan(text, options, changes = []) {
  const settings = config(options)
  const cells = passage(text)
  requireThat(settings.mode === 'key', 'wrong_mode')
  requireThat(Array.isArray(changes) && changes.length <= cells.length, 'invalid_layout_change')
  for (const [index, change] of changes.entries()) {
    requireThat(change && Number.isInteger(change.at) && change.at >= 0 && change.at < cells.length &&
      (index === 0 || change.at > changes[index - 1].at), 'invalid_layout_change')
    requireThat(Object.keys(change).length === 2 && Object.hasOwn(change, 'layout'), 'invalid_layout_change')
    config({ layout: change.layout })
  }
  const errors = mistakes(cells.length, settings)
  const actions = []
  let layout = settings.layout
  let restart = 0
  let wrong = false
  let change = 0
  function add(key, position, reason) {
    actions.push({ ...stroke(key, layout), position, reason })
  }

  for (const [position, expected] of cells.entries()) {
    if (changes[change]?.at === position) {
      layout = changes[change++].layout
    }
    const error = errors.has(position)
    add(error ? (expected === 'x' ? 'z' : 'x') : expected, position, error ? 'mistake' : 'initial')
    if (error) wrong = true
    const boundary = expected === ' ' || position === cells.length - 1
    if (wrong && (settings.correction === 'immediate' || (settings.correction === 'word' && boundary))) {
      const from = settings.correction === 'word' ? restart : position
      for (let i = position; i >= from; i--) add('Backspace', i, 'undo')
      for (let i = from; i <= position; i++) add(cells[i], i, 'repair')
      wrong = false
    }
    if (boundary) restart = position + 1
  }
  requireThat(change === changes.length, 'invalid_layout_change')
  return actions
}
