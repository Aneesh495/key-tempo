import { run } from '../web/core/run.js'

if (process.argv[2] !== 'demo') {
  console.error('Usage: node bin/tempo.js demo')
  process.exitCode = 2
} else {
  let value = ''
  const score = await run('Tempo!', ({ index, iteration, key }) => {
    const observed = { iteration, index, key, time: performance.now() }
    value += key
    return { key: observed, edit: { iteration, index, type: 'insertText', data: key, value, time: performance.now() } }
  })
  console.log(JSON.stringify({ surface: 'memory', actor: 'bot', ...score }))
}
