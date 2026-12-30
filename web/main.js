import { Session } from './core/run.js'
import { Editor } from './editor.js'

const editor = document.querySelector('#editor')
const play = document.querySelector('#play')
const score = document.querySelector('#score')
play.onclick = async () => {
  play.disabled = true
  editor.readOnly = false
  editor.value = ''
  editor.focus()
  const session = new Session(document.querySelector('#prompt').textContent, { accuracy: 100 })
  const result = await session.play(new Editor(editor, session))
  score.textContent = result.status + ' · ' + result.wpm.toFixed(1) + ' WPM'
  play.disabled = false
}
