export class LabError extends Error {
  constructor(code) {
    super(code)
    this.code = code
  }
}

export function requireThat(condition, code) {
  if (!condition) throw new LabError(code)
}

const segmenter = new Intl.Segmenter('en', { granularity: 'grapheme' })

export function split(text) {
  return Array.from(segmenter.segment(text), part => part.segment)
}

export function passage(text) {
  requireThat(typeof text === 'string' && text.isWellFormed() && text.length <= 8192, 'invalid_text')
  requireThat(!/[\p{Cc}\p{Cs}\p{Zl}\p{Zp}\u202a-\u202e\u2066-\u2069]/u.test(text), 'unsupported_input')
  const cells = split(text)
  requireThat(cells.every(cell => !/^[\p{M}\p{Cf}]+$/u.test(cell)), 'unsupported_input')
  requireThat(cells.length > 0 && cells.length <= 512 && cells.every(cell => cell.length <= 48), 'invalid_length')
  return cells
}
