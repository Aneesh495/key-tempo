import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import { once } from 'node:events'
import { requireThat } from '../web/core/text.js'

export class NativeEditor {
  constructor(iteration, window = false) {
    this.iteration = iteration
    this.child = spawn(new URL('../.build/desk', import.meta.url).pathname, window ? ['--window'] : [],
      { stdio: ['pipe', 'pipe', 'ignore'] })
    this.child.on('error', () => this.close())
    this.child.stdin.on('error', () => this.close())
    this.lines = createInterface({ input: this.child.stdout, crlfDelay: Infinity })
    this.offset = null
  }

  async request(data, signal) {
    const timed = AbortSignal.timeout(2000)
    const reply = once(this.lines, 'line', { signal: AbortSignal.any([timed, signal]) })
    this.child.stdin.write(data + '\n')
    const [line] = await reply
    requireThat(line.length < 65536, 'invalid_receipt')
    const result = JSON.parse(line)
    requireThat(!result.error, result.error)
    return result
  }

  async ready(signal) {
    this.clockBound = Infinity
    const deadline = performance.now() + 1500
    for (let i = 0; i < 9; i++) {
      const start = performance.now()
      const { clock, focused } = await this.request('clock', signal)
      const stop = performance.now()
      requireThat(Number.isFinite(clock), 'clock_order')
      if (!focused) {
        requireThat(stop < deadline, 'focus_lost')
        await new Promise(resolve => setTimeout(resolve, 20))
        i--
        continue
      }
      if ((stop - start) / 2 < this.clockBound) {
        this.offset = (start + stop) / 2 - clock
        this.clockBound = (stop - start) / 2
      }
    }
  }

  async send(action, signal) {
    requireThat(this.offset !== null, 'unready_surface')
    const pair = await this.request(JSON.stringify({ iteration: this.iteration, ...action }), signal)
    for (const event of [pair.key, pair.edit]) {
      requireThat(event, 'missing_receipt')
      event.nativeTime = event.time
      event.time += this.offset
    }
    return pair
  }

  close() {
    this.lines.close()
    this.child.stdin.end()
    this.child.kill()
  }
}
