import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { ok } from 'node:assert/strict'

export function sha(bytes) {
  return createHash('sha256').update(bytes).digest('hex')
}

export function source() {
  const roots = ['web', 'verify', 'native', 'lab', 'bin', 'package.json', 'package-lock.json', 'Makefile']
  const entries = {}
  function walk(path) {
    for (const item of readdirSync(path, { withFileTypes: true })) {
      const name = path + '/' + item.name
      if (item.isDirectory()) walk(name)
      else {
        ok(item.isFile())
        entries[name] = sha(readFileSync(name))
      }
    }
  }
  for (const name of roots) {
    if (name.includes('.') || name === 'Makefile') entries[name] = sha(readFileSync(name))
    else walk(name)
  }
  return sha(JSON.stringify(Object.entries(entries).sort()))
}

export function revision() {
  const git = args => execFileSync('git', args, { encoding: 'utf8' }).trim()
  ok(!git(['status', '--porcelain']), 'dirty_source')
  return git(['rev-parse', 'HEAD'])
}
