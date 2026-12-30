import { Observer } from './observer.js'
import { requireThat } from './text.js'

export class MemoryEditor {
  constructor(iteration) {
    this.observer = new Observer(iteration)
    this.cells = []
  }

  send(action) {
    const { key } = action
    this.observer.onKey({ ...action, time: performance.now(), trusted: false })
    const erase = key === 'Backspace'
    requireThat(!erase || this.cells.length > 0, 'invalid_delete')
    if (erase) this.cells.pop()
    else this.cells.push(key)
    this.observer.onEdit({
      time: performance.now(), trusted: false, value: this.cells.join(''),
      type: erase ? 'deleteContentBackward' : 'insertText', data: erase ? null : key
    })
    return this.observer.take()
  }

  close() {
    this.cells.length = 0
    this.observer.clear()
  }
}
