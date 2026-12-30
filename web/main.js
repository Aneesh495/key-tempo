import { Session } from './core/run.js'
import { MemoryEditor } from './core/memory.js'

const play = document.querySelector('#play')
const score = document.querySelector('#score')
play.onclick = async () => {
  play.disabled = true
  const session = new Session(document.querySelector('#prompt').textContent, { accuracy: 100 })
  const surface = new MemoryEditor(session.ledger.iteration)
  const result = await session.play(surface, () => {
    document.querySelector('#editor').value = session.ledger.cells.join('')
  })
  score.textContent = 'Memory bot: ' + result.wpm.toFixed(1) + ' WPM'
  play.disabled = false
}
