import { Ledger } from './ledger.js'
import { passage, requireThat } from './text.js'

export async function run(prompt, send, wpm = 120) {
  const cells = passage(prompt)
  requireThat(Number.isFinite(wpm) && wpm > 0 && wpm <= 1200, 'invalid_speed')
  const iteration = crypto.randomUUID()
  const ledger = new Ledger(prompt, performance.now(), iteration)
  for (const [index, key] of cells.entries()) {
    const due = ledger.start + (index + 1) * 12000 / wpm
    while (performance.now() < due) {
      await new Promise(resolve => setTimeout(resolve, due - performance.now()))
    }
    const receipt = await send({ index, iteration, key })
    ledger.receive(receipt?.key, receipt?.edit)
  }
  return ledger.score()
}
