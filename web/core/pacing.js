import { random } from './passages.js'
import { requireThat } from './text.js'

export function deadlines(actions, settings) {
  const next = random(settings.seed ^ 0x23af891b || 1)
  let elapsed = 0
  const interval = 12000 / settings.speed
  return actions.map(({ key }, i) => {
    const variation = 1 + (next() * 2 - 1) * settings.jitter / 100
    const group = i % settings.burst === 0 ? 0.4 + 0.6 * settings.burst : 0.4
    const pause = i > 0 && /[.!?,;:]/u.test(actions[i - 1].key) ? settings.slowdown : 1
    const complexity = key.length > 1 && key !== 'Backspace' ? settings.slowdown : 1
    elapsed += interval * variation * group * pause * complexity
    return elapsed
  })
}

export async function waitUntil(due, signal) {
  for (;;) {
    signal.throwIfAborted()
    const remaining = due - performance.now()
    if (remaining <= 0) return
    await new Promise(resolve => setTimeout(resolve, Math.min(25, remaining)))
  }
}

export function checkClock(last, now, due) {
  requireThat(Number.isFinite(now) && now >= last && now >= due, 'clock_order')
  requireThat(now - Math.max(last, due) <= 2000, 'stale_target')
}
