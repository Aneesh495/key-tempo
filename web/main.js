import { run } from './core/run.js'

const editor = document.querySelector('#editor')
const play = document.querySelector('#play')
const score = document.querySelector('#score')

play.onclick = async () => {
  editor.value = ''
  play.disabled = true
  editor.focus()
  try {
    const result = await run(document.querySelector('#prompt').textContent, action => {
      const { index, iteration, key } = action
      const event = new KeyboardEvent('keydown', { key, cancelable: true })
      if (!editor.dispatchEvent(event)) return
      const observed = { index, iteration, key: event.key, time: performance.now() }
      editor.value += event.key
      return { key: observed, edit: { index, iteration, data: event.key, value: editor.value, type: 'insertText', time: performance.now() } }
    })
    score.textContent = 'Bot: ' + result.wpm.toFixed(1) + ' WPM'
  } catch (error) {
    score.textContent = error.code
  } finally {
    play.disabled = false
  }
}
