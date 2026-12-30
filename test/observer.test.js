import test from 'node:test'
import assert from 'node:assert/strict'
import { Observer } from '../web/core/observer.js'

test('duplicate, reversed and unpaired events never create an accepted pair', () => {
  const logger = new Observer('fresh')
  assert.throws(() => logger.onEdit({}), { code: 'out_of_order' })
  logger.onKey({ key: 'x' })
  assert.throws(() => logger.onKey({ key: 'x' }), { code: 'out_of_order' })
  assert.throws(() => logger.take(), { code: 'missing_receipt' })
  logger.onEdit({ data: 'x' })
  assert.throws(() => logger.onEdit({}), { code: 'out_of_order' })
  assert.equal(logger.take().edit.index, 0)
  assert.throws(() => logger.take())
})
