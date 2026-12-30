import { readFileSync, statSync } from 'node:fs'
import { deepStrictEqual, ok } from 'node:assert/strict'
import { source, sha } from './source.js'
import { replay } from './replay.js'
import { summarize } from './summary.js'
import { checkProbes } from './safety.js'
import { workload } from '../lab/workload.js'

export const files = ['meta.json', 'events.jsonl', 'safety.json', 'summary.json']

export function readBundle(path) {
  const read = file => {
    const name = path + '/' + file
    ok(statSync(name).size <= 64000000, 'evidence_limit')
    return readFileSync(name, 'utf8')
  }
  const data = Object.fromEntries(files.map(file => [file, read(file)]))
  const manifest = JSON.parse(read('manifest.json'))
  return { data, manifest }
}

export function hashes(data) {
  return Object.fromEntries(files.map(file => [file, sha(data[file])]))
}

export function verify(bundle, expectedRevision) {
  const { data, manifest } = bundle
  deepStrictEqual(hashes(data), manifest)
  const meta = JSON.parse(data['meta.json'])
  ok(meta.version === 1 && /^[a-f0-9]{40}$/.test(meta.revision))
  if (expectedRevision) ok(meta.revision === expectedRevision)
  ok(meta.source === source(), 'source_mismatch')
  ok(meta.node === '24.21.0' && meta.browser === '153.0.8010.12')
  ok(typeof meta.native === 'boolean' && meta.wallMs > 0 && meta.wallMs < 120000)
  ok(meta.native ? /^[a-f0-9]{64}$/.test(meta.nativeSha256) : meta.nativeSha256 === null)
  ok(['darwin', 'win32', 'linux'].includes(meta.platform))
  ok(meta.native === (meta.platform === 'darwin'))
  const specs = workload(meta.native)
  ok(meta.workload === sha(JSON.stringify(specs)))
  const rows = data['events.jsonl'].trimEnd().split('\n')
  ok(rows.length === specs.length)
  const seen = new Set()
  const limits = []
  const keyboard = []
  const paired = new Map()
  const records = rows.map((line, i) => {
    const spec = specs[i]
    const row = JSON.parse(line)
    ok(!seen.has(row.iteration))
    seen.add(row.iteration)
    const score = replay(spec, row)
    if (spec.category === 'limit') {
      ok(score.exact && score.accepted === score.target)
      limits.push(row.events.map(event => [event.pair.key.key, event.pair.key.code, event.pair.edit.value]))
    }
    if (spec.category === 'keyboard-limit') {
      keyboard.push(row.events.map(event => [event.pair.key.code, event.pair.edit.value]))
    }
    if (spec.category === 'paired') {
      const initial = row.events.filter(event => ['initial', 'mistake'].includes(event.action.reason))
        .map(event => event.pair.key.key)
      if (paired.has(spec.text)) deepStrictEqual(paired.get(spec.text), initial)
      else paired.set(spec.text, initial)
      ok(score.exact === (spec.options.correction !== 'none'))
    }
    if (spec.category === 'paced' || spec.surface === 'trusted') {
      ok(score.exact && score.accepted === score.target && score.wpm > 0)
    }
    return { spec, row, score }
  })
  ok(limits.length === 5)
  for (const run of limits.slice(1)) deepStrictEqual(run, limits[0])
  ok(keyboard.length === 5 && paired.size === 4)
  for (const run of keyboard.slice(1)) deepStrictEqual(run, keyboard[0])
  checkProbes(JSON.parse(data['safety.json']))
  ok(meta.intervals.length === 1080)
  let last = meta.batchStart
  for (const [index, [start, end]] of meta.intervals.entries()) {
    ok(start >= last && end > start && end - start >= records[index].score.elapsed)
    last = end
  }
  ok(last - meta.batchStart === meta.wallMs)
  const summary = summarize(records, meta.wallMs)
  deepStrictEqual(summary, JSON.parse(data['summary.json']))
  ok(summary.generated.passages === 1080 && meta.wallMs >= summary.generated.elapsed)
  return summary
}
