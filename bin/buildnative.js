import { mkdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'

if (process.platform !== 'darwin') throw Error('AppKit requires macOS')
mkdirSync('.build', { recursive: true })
execFileSync('swiftc', ['-swift-version', '5', 'native/Desk.swift', '-o', '.build/desk'], { stdio: 'inherit' })
