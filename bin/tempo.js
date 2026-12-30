import { readFileSync, statSync } from 'node:fs'
import { verifyStudy } from '../verify/study.js'
import { Session } from '../web/core/run.js'
import { MemoryEditor } from '../web/core/memory.js'
import { LabError, requireThat } from '../web/core/text.js'
import { config } from '../web/core/config.js'
import { report } from '../lab/rights.js'
import { NativeEditor } from '../lab/native.js'
import { readBundle, verify } from '../verify/bundle.js'
import { negative } from '../verify/negative.js'
import { revision } from '../verify/source.js'

async function demo(surface, input, visible = false) {
  const options = config(input ? input.options : { speed: 120, accuracy: 100 })
  const text = input?.text ?? 'Tempo!'
  const session = new Session(text, options)
  const iteration = session.ledger.iteration
  const editor = surface === 'memory' ? new MemoryEditor(iteration) : new NativeEditor(iteration, visible)
  try {
    if (surface !== 'memory') {
      await editor.ready(session.controller.signal)
      session.ledger.start = session.ledger.last = performance.now()
    }
    const score = await session.play(editor)
    console.log(JSON.stringify({ surface, actor: 'bot', ...score }))
    if (score.status !== 'complete') process.exitCode = 1
  } finally {
    editor.close()
  }
}

async function input() {
  const parts = []
  let bytes = 0
  for await (const chunk of process.stdin) {
    bytes += chunk.length
    requireThat(bytes <= 65536, 'input_limit')
    parts.push(chunk)
  }
  const value = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(parts)))
  requireThat(value && typeof value.text === 'string' &&
    Object.keys(value).every(key => ['text', 'options'].includes(key)), 'invalid_input')
  return value
}

async function main([command, arg, extra]) {
  requireThat(!extra, 'invalid_command')
  switch (command) {
    case 'demo':
    case 'native':
      const visible = command === 'native' && arg === '--window'
      requireThat(!arg || visible || arg === '--stdin', 'invalid_command')
      return demo(command === 'demo' ? 'memory' : 'appkit', arg === '--stdin' ? await input() : null, visible)
    case 'verify-study':
      requireThat(arg && statSync(arg).size <= 512000, 'invalid_study')
      console.log(JSON.stringify(verifyStudy(JSON.parse(readFileSync(arg, 'utf8')))))
      return
    case 'rights':
      requireThat(!arg, 'invalid_command')
      console.log(JSON.stringify(report()))
      return
    case 'acceptance': {
      requireThat(!arg, 'invalid_command')
      const { campaign } = await import('../lab/campaign.js')
      console.log(JSON.stringify(await campaign(), null, 2))
      return
    }
    case 'negative':
    case 'verify': {
      const path = arg ?? 'evidence/' + revision()
      const bundle = readBundle(path)
      if (command === 'negative') {
        console.log(JSON.stringify(negative(bundle, process.env.KEY_TEMPO_REVISION)))
        return
      }
      const summary = verify(bundle, process.env.KEY_TEMPO_REVISION)
      console.log(JSON.stringify({ status: 'verified', count: summary.count, challenge: summary.challenge }))
      return
    }
    default: throw new LabError('invalid_command')
  }
}

try {
  await main(process.argv.slice(2))
} catch (error) {
  const code = error instanceof LabError ? error.code : error instanceof SyntaxError ? 'invalid_json' :
    error.code === 'ERR_ASSERTION' ? 'evidence_rejected' : 'runtime_failed'
  console.error(JSON.stringify({ status: 'failed', code }))
  process.exitCode = 1
}
