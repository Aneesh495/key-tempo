import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync, statSync, copyFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { strict as assert } from 'node:assert'
import { revision, sha } from '../verify/source.js'
import { verify, readBundle } from '../verify/bundle.js'
import { negative } from '../verify/negative.js'

const repo = 'Aneesh495/key-tempo'
const tag = 'v' + JSON.parse(readFileSync('package.json')).version
const revisionId = revision()
const folder = resolve(process.argv[3] ?? '../stage')
const asset = name => resolve(folder, name)
const git = args => execFileSync('git', args, { encoding: 'utf8' }).trim()
const remote = path => execFileSync('gh', ['api', 'repos/' + repo + (path ? '/' + path : '')], { encoding: 'utf8' })
const exec = (file, args) => execFileSync(file, args, { stdio: 'inherit', timeout: 150000 })
const files = ['key-tempo.tar.gz', 'linux-evidence.tar.gz', 'macos-evidence.tar.gz',
  'key-tempo-macos-arm64.tar.gz', 'windows-evidence.tar.gz', 'release-notes.md', 'negative-controls.json']

function checkSource() {
  assert.match(tag, /^v\d+\.\d+\.\d+-rc\.\d+$/)
  assert.equal(git(['remote', 'get-url', 'origin']).replace(/\.git$/, ''), 'https://github.com/' + repo)
  const info = JSON.parse(remote(''))
  assert.equal(info.full_name, repo)
  assert.equal(info.visibility, 'public')
  assert.equal(JSON.parse(remote('commits/main')).sha, revisionId)
  assert.equal(JSON.parse(remote('commits/' + tag)).sha, revisionId)
  assert.equal(git(['rev-parse', tag + '^{commit}']), revisionId)
}

function stage() {
  assert.equal(process.platform, 'darwin')
  assert.equal(process.arch, 'arm64')
  const windows = readBundle(asset('windows/' + revisionId))
  assert.equal(JSON.parse(windows.data['meta.json']).platform, 'win32')
  const windowsSummary = verify(windows, revisionId)
  const path = 'evidence/' + revisionId
  const bundle = readBundle(path)
  const summary = verify(bundle, revisionId)
  const meta = JSON.parse(bundle.data['meta.json'])
  assert.equal(meta.native, true)
  assert.equal(meta.nativeSha256, sha(readFileSync('.build/desk')))
  const rejections = negative(bundle, revisionId)
  assert.equal(rejections.length, 14)
  mkdirSync(folder, { recursive: true, mode: 0o700 })
  const temp = asset('mac-build')
  mkdirSync(temp)
  exec('git', ['archive', '--format=tar', '--prefix=key-tempo/', '-o', asset('source.tar'), revisionId])
  exec('tar', ['-xf', asset('source.tar'), '-C', temp])
  mkdirSync(resolve(temp, 'key-tempo/.build'))
  copyFileSync('.build/desk', resolve(temp, 'key-tempo/.build/desk'))
  exec('tar', ['-czf', asset('key-tempo-macos-arm64.tar.gz'), '-C', temp, 'key-tempo'])
  exec('tar', ['-czf', asset('macos-evidence.tar.gz'), '-C', 'evidence', revisionId])
  exec('tar', ['-czf', asset('windows-evidence.tar.gz'), '-C', asset('windows'), revisionId])
  writeFileSync(asset('negative-controls.json'), JSON.stringify(rejections, null, 2))
  const rate = n => n.toFixed(2)
  const challenge = summary.challenge
  const notes = [
    '# Key Tempo ' + tag,
    '',
    'Source revision `' + revisionId + '`.',
    '',
    'The portable archive runs with Node 24.21.0. The macOS arm64 archive includes the AppKit bridge built on ' + meta.cpu + '. Run `make start` for the browser or `node bin/tempo.js native` for the native demo.',
    '',
    '## Windows browser and CLI',
    '',
    'The Windows runner replayed ' + windowsSummary.count + ' cases, including ' + windowsSummary.generated.passages +
      ' generated passages. Chromium accepted ' + windowsSummary.keyboardLimit.correct +
      ' graphemes across five rapid keyboard trials. This coverage uses the browser and Node CLI.',
    '',
    '## macOS evidence',
    '',
    'The verifier replayed ' + summary.count + ' cases. The generated set contained ' + summary.generated.passages +
      ' passages, ' + summary.generated.exact + ' exact matches and ' + summary.generated.accepted +
      ' received insertions. First-pass accuracy was ' + rate(summary.generated.firstAccuracy * 100) +
      '%. Corrected accuracy was ' + rate(summary.generated.correctedAccuracy * 100) + '%.',
    '',
    'The generated set had ' + summary.generated.belowResolution + ' passages below the browser clock resolution. Individual rates for those passages are unmeasured.',
    '',
    'The unpaced synthetic stress test sustained ' + rate(summary.sustainedWpm) + ' accepted WPM across the full generated batch, including verification and browser overhead.',
    '',
    '| Requested WPM | Accepted WPM | p95 lateness (ms) | Correct graphemes |',
    '| --- | --- | --- | --- |',
    ...Object.entries(summary.paced).map(([speed, metrics]) =>
      '| ' + speed + ' | ' + rate(metrics.wpm) + ' | ' + rate(metrics.p95DriftMs) + ' | ' + metrics.correct + ' |'),
    '',
    'The held-out run stopped on blur at ' + challenge.accepted + ' graphemes and ' + rate(challenge.wpm) +
      ' accepted WPM. The final edit was receipt ' + challenge.finalReceipt.index + ' with zero-based indexing. The observed prefix was `' + challenge.value + '`.',
    '',
    'The AppKit view gave up first responder after ' + summary.appkitFocus.accepted +
      ' accepted graphemes at ' + rate(summary.appkitFocus.wpm) + ' WPM. Its stop receipt recorded ' +
      summary.appkitFocus.stopReceipt.count + ' edits. The scheduler sent no further keys.',
    '',
    'The independent Chromium keyboard sender completed five rapid repetitions with ' +
      summary.keyboardLimit.correct + ' accepted graphemes and p95 round trip of ' +
      rate(summary.keyboardLimit.p95RoundTripMs) + ' ms. These were automated key events.',
    '',
    '| Requested WPM | Keyboard WPM | p95 sender lateness (ms) | Correct graphemes |',
    '| --- | --- | --- | --- |',
    ...Object.entries(summary.keyboard).map(([speed, metrics]) =>
      '| ' + speed + ' | ' + rate(metrics.wpm) + ' | ' + rate(metrics.p95DriftMs) + ' | ' + metrics.correct + ' |'),
    '',
    'The slow browser control measured ' + rate(summary.control.control.wpm) + ' WPM. The bot measured ' +
      rate(summary.control.bot.wpm) + ' WPM on the same text. Both runs were automated.',
    '',
    'All 14 altered bundles failed replay after their hashes were recomputed. Each evidence archive includes the full event stream, safety probes, summary and payload hashes.',
    '',
    '## Open gates',
    '',
    'The voluntary Slow comparison page supports a local participant and bot study with text-free receipt verification. The release contains automated controls only.',
    '',
    'A human participant, physical keyboard limits and a version-specific authorized TypingClub run remain open. The project size requirement remains open. This is an owned-lab prerelease.',
    '',
    '## Replay',
    '',
    'Verify SHA256SUMS, extract the project and any evidence archive, then run `node bin/tempo.js verify /path/to/' + revisionId + '` from the project directory.'
  ]
  writeFileSync(asset('release-notes.md'), notes.join('\n') + '\n')
}

function manifest() {
  const lines = files.map(name => {
    assert.ok(statSync(asset(name)).size < 64000000)
    return sha(readFileSync(asset(name))) + '  ' + name
  })
  return lines.join('\n') + '\n'
}

function check() {
  assert.equal(readFileSync(asset('SHA256SUMS'), 'utf8'), manifest())
  const release = JSON.parse(remote('releases/tags/' + tag))
  assert.equal(release.draft, false)
  assert.equal(release.prerelease, true)
  assert.equal(release.tag_name, tag)
  assert.deepEqual(release.assets.map(item => item.name).sort(), [...files, 'SHA256SUMS'].sort())
  for (const item of release.assets) {
    assert.equal(item.digest, 'sha256:' + sha(readFileSync(asset(item.name))))
  }
  console.log(JSON.stringify({ revision: revisionId, release: release.html_url, assets: release.assets.length }))
}

checkSource()
switch (process.argv[2]) {
  case 'stage': stage(); break
  case 'manifest': writeFileSync(asset('SHA256SUMS'), manifest()); break
  case 'verify': check(); break
  default: throw Error('Expected stage, manifest or verify')
}
