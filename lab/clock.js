import { requireThat } from '../web/core/text.js'

export class NativeClock {
  constructor() {
    this.samples = []
    this.lower = -Infinity
    this.upper = Infinity
  }

  sample(start, native, end) {
    requireThat(Number.isFinite(native) && end >= start, 'clock_order')
    this.lower = Math.max(this.lower, start - native)
    this.upper = Math.min(this.upper, end - native)
    requireThat(this.lower <= this.upper, 'clock_order')
    this.samples.push({ start, native, end })
  }

  align(pair, start, end) {
    requireThat(pair.key && pair.edit, 'missing_receipt')
    const first = pair.key.time
    const last = pair.edit.time
    requireThat(Number.isFinite(first) && Number.isFinite(last) && first <= last, 'clock_order')
    const lower = Math.max(this.lower, start - first)
    const upper = Math.min(this.upper, end - last)
    requireThat(lower <= upper && end - start <= 2000, 'clock_order')
    const offset = (lower + upper) / 2
    for (const event of [pair.key, pair.edit]) {
      event.nativeTime = event.time
      event.time += offset
    }
    pair.exchange = { start, end, offset }
    return pair
  }
}
