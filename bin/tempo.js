import { Session } from '../web/core/run.js'
import { MemoryEditor } from '../web/core/memory.js'

if (process.argv[2] !== 'demo') {
  console.error('Usage: node bin/tempo.js demo')
  process.exitCode = 2
} else {
  const session = new Session('Tempo!', { accuracy: 100, speed: 120 })
  const score = await session.play(new MemoryEditor(session.ledger.iteration))
  console.log(JSON.stringify({ surface: 'memory', actor: 'bot', ...score }))
}
