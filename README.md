# Key Tempo

A private typing lab for measuring what an editor actually receives. Run a bot, type the same passage yourself, and compare the two. A rejected key earns zero credit. The browser and macOS editors use the same planner and scorekeeper.

## Start

Use Node 24.21.0. There are no runtime dependencies for browser practice or the memory demo.

```sh
make start
```

Open http://127.0.0.1:4173. Pick a language or enter a passage you have permission to use. Choose Practice for manual entry or Run bot for a paced demonstration. Escape stops either run. Use the slider to inspect individual receipts and the comparison table to download a text-free study summary.

For an optional participant study, open [Slow comparison](http://127.0.0.1:4173/study.html). The download contains timestamps and match flags. Run `node bin/tempo.js verify-study /path/to/key-tempo-study.json` to replay the counts and timing locally. The result identifies operator-supplied observations. Browser trust flags alone cannot establish human participation.

The per-key mode blocks paste, cuts and drops. Copy mode fills the editor without recording a score. The prompt stays in memory. Clear session removes the current passage and comparison.

## Run from a terminal

```sh
make demo
printf '%s\n' '{"text":"Café, mañana!","options":{"layout":"dvorak","accuracy":95,"speed":600}}' | node bin/tempo.js demo --stdin
```

On macOS, build the AppKit bridge with `make native` and run `node bin/tempo.js native`. Add `--window` for an interactive window or `--stdin` for private JSON input. The bridge dispatches an NSEvent directly to its own NSTextView. A separate NSTextStorage delegate records edits.

## Measurements

A word is five graphemes. Raw WPM counts all received insertions. Accepted WPM counts the surviving correct positions. Both divide by actual elapsed time through the final edit. The speed setting controls the intended action cadence. Pauses, repairs and editor delays affect the result.

The bot uses virtual keys, including Shift and one-hand mirror chords. Composed Unicode is a single owned editor action. The browser observes keydown, beforeinput and input. The benchmark includes a separate Chromium keyboard control using trusted browser events at a slow pace. That control is automated. Human practice is an explicit operator action.

![Architecture](docs/diagrams/system.svg)

## Verify

```sh
make bootstrap
make test
make acceptance
make verify
node bin/tempo.js negative
```

On macOS, run `make native` before the tests. The acceptance command needs a clean Git checkout and creates a revision-specific evidence directory. The workload has 1,080 generated passages, a held-out focus loss, paced trials, matched correction policies, long repetitions, a slow control and a bot comparison. The independent Chromium sender also measures three high-speed profiles and five rapid keyboard trials. AppKit adds five cases on macOS, including an actual first-responder transfer. Use the release's evidence directory as an explicit argument to `node bin/tempo.js verify` to replay without a fresh campaign.

See the [release](https://github.com/Aneesh495/key-tempo/releases) for measured results and the SHA-256 manifest. The [methods](docs/method.md) explain the difference between synthetic stress throughput and paced WPM.

## Coverage

| Surface | Scope |
| --- | --- |
| Browser | Chromium, local textarea, virtual bot and manual practice |
| macOS | AppKit synthetic events, text storage and optional foreground window |
| Linux | Browser and CLI |
| Windows | Browser and CLI on Windows Server 2025 with Chromium |
| TypingClub | Disabled pending explicit, version-specific permission |

On Windows, run `npm start` for practice. Use `npm ci`, `node node_modules/playwright-core/cli.js install chromium --only-shell`, `npm test`, `node bin/tempo.js acceptance` and `node bin/tempo.js verify` for the full campaign.

The [target policy](docs/target.md) records which editions and modes remain unverified. No external accounts or published scores are used.

[Release procedure](docs/release.md) · [Walkthroughs](docs/walkthroughs.md) · [Data contracts](docs/contracts.md) · [Runbook](docs/operations.md) · [Design decisions](docs/decisions/README.md) · [Diagrams](docs/diagrams/README.md)

## References

[W3C UI Events, February 2026 draft](https://www.w3.org/TR/2026/WD-uievents-20260221/) · [Unicode text segmentation, revision 49](https://www.unicode.org/reports/tr29/tr29-49.html)

The runtime records its actual ICU and Unicode versions. All built-in passages are original. There are no external datasets, lesson exports or pretrained models.
