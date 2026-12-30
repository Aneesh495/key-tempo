import { requireThat } from './text.js'

export const defaults = Object.freeze({
  version: 1, speed: 180, accuracy: 98, jitter: 0, burst: 1, slowdown: 1,
  correction: 'immediate', layout: 'qwerty', seed: 38, mode: 'key', voice: 'off'
})

const ranges = {
  speed: [10, 1200], accuracy: [0, 100], jitter: [0, 50], burst: [1, 12],
  slowdown: [1, 5], seed: [1, 4294967295]
}
const options = {
  correction: ['immediate', 'word', 'none'], layout: ['qwerty', 'dvorak', 'left', 'right', 'touch'],
  mode: ['key', 'copy'], voice: ['off', 'letter', 'word']
}

export function config(input = {}) {
  requireThat(input && Object.getPrototypeOf(input) === Object.prototype, 'invalid_config')
  requireThat(Object.keys(input).every(key => Object.hasOwn(defaults, key)), 'unknown_setting')
  const result = { ...defaults, ...input }
  requireThat(result.version === 1, 'unsupported_version')
  for (const [key, [low, high]] of Object.entries(ranges)) {
    const value = result[key]
    requireThat(Number.isFinite(value) && value >= low && value <= high, 'invalid_' + key)
  }
  for (const key of ['seed', 'burst', 'speed', 'accuracy', 'jitter']) {
    requireThat(Number.isInteger(result[key]), 'invalid_' + key)
  }
  for (const [key, values] of Object.entries(options)) {
    requireThat(values.includes(result[key]), 'invalid_' + key)
  }
  return Object.freeze(result)
}
