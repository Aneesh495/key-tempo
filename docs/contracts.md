# Data contracts

The browser, CLI and benchmark use the same [settings](../web/core/config.js). Version 1 accepts only the following fields. Missing fields take the defaults below.

| Setting | Default | Domain |
| --- | --- | --- |
| version | 1 | 1 |
| speed | 180 | 10 to 1200 integer WPM |
| accuracy | 98 | 0 to 100 integer percent |
| jitter | 0 | 0 to 50 integer percent |
| burst | 1 | 1 to 12 actions |
| slowdown | 1 | 1 to 5 multiplier |
| seed | 38 | 1 to 4294967295 |
| layout | qwerty | qwerty, dvorak, left, right, touch |
| correction | immediate | immediate, word, none |
| mode | key | key, copy |
| voice | off | off, letter, word |

The CLI accepts a UTF-8 JSON object with `text` and optional `options` from standard input. The limit is 65,536 bytes. The text limit is 512 extended graphemes, 48 UTF-16 units each and 8,192 units overall. Control characters, line separators, standalone marks and bidi overrides fail validation. No normalization is applied. Composed and decomposed forms can look identical and score differently.

## Receipt protocol

An iteration is a random UUID. A key observer provides index, time, key, code, modifier states, kind and trust. An independent editor observer supplies its own index, time, edit type, inserted data and full resulting value. Browser receipts include a beforeinput timestamp. AppKit receipts include native monotonic times, the actual request interval and an offset derived from nine calibration samples. The focus challenge also records the NSTextView resignation and the final key and edit counts. Every index starts at zero. A missing, repeated or reversed pair terminates the run.

A legal insertion changes only the tail by one complete grapheme. A legal deletion removes the final grapheme. The [ledger](../web/core/ledger.js) checks both the edit and the resulting buffer before increasing the score. An accepted insertion can still be a mistake. An erasure counts separately. A finished bot can report errors when corrections are disabled.

## Evidence files

- `meta.json` binds the revision, source digest, workload digest, browser, runtime, platform, and passage-level wall intervals.
- `events.jsonl` has one row per case, in fixture order. Events contain planned actions, two receipts and timing. The trusted control uses a separate Node sender schedule and browser receipt clock.
- `safety.json` contains stopped cases, event types and counters. It omits input text.
- `summary.json` is recomputed on replay. It includes pooled and per-category metrics.
- `manifest.json` hashes the four payloads. The release manifest covers the archive itself.

Raw text is recorded only for the built-in acceptance workload. The ordinary summary contains aggregate numbers, actor labels and layouts. The separate voluntary study exports only event indices, match bits, backspace flags, trust flags and relative times alongside its totals. Reset clears the current browser state. The CLI emits summary counts and error codes. Neither interface needs a user account.
