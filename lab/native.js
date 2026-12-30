import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import { once } from 'node:events'
import { NativeClock } from './clock.js'
import { requireThat } from '../web/core/text.js'

export class NativeEditor {
  constructor(iteration, window = false, probe = false) {
    this.iteration = iteration
    const args = window ? ['--window'] : probe ? ['--focus-probe'] : []
    this.child = spawn(new URL('../.build/desk', import.meta.url).pathname, args,
      { stdio: ['pipe', 'pipe', 'ignore'] })
    this.child.on('error', () => this.close())
    this.child.stdin.on('error', () => this.close())
    this.lines = createInterface({ input: this.child.stdout, crlfDelay: Infinity })
    this.clock = new NativeClock()
    this.closed = false
  }

  async request(data, signal) {
    const booting = data === 'clock' && this.clock.samples.length === 0
    const timed = AbortSignal.timeout(booting ? 10000 : 2000)
    const reply = once(this.lines, 'line', { signal: AbortSignal.any([timed, signal]) })
    this.child.stdin.write(data + '\n')
    const [line] = await reply
    requireThat(line.length < 65536, 'invalid_receipt')
    const result = JSON.parse(line)
    requireThat(!result.error, result.error)
    return result
  }

  async ready(signal) {
    const deadline = performance.now() + 10000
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
      this.clock.sample(start, clock, stop)
    }
  }

  async send(action, signal) {
    requireThat(this.clock.samples.length === 9, 'unready_surface')
    const start = performance.now()
    const pair = await this.request(JSON.stringify({ iteration: this.iteration, ...action }), signal)
    return this.clock.align(pair, start, performance.now())
  }

  async transfer(signal) {
    const start = performance.now()
    const { stop } = await this.request('transfer', signal)
    const end = performance.now()
    requireThat(stop?.iteration === this.iteration && stop.type === 'resignFirstResponder', 'missing_receipt')
    requireThat(stop.time + this.clock.upper >= start && stop.time + this.clock.lower <= end, 'clock_order')
    return { ...stop, start, end }
  }

  close() {
    if (this.closed) return
    this.closed = true
    this.lines.close()
    this.child.stdin.end()
    this.child.kill()
  }
}
