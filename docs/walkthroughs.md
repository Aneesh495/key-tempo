# Four runs to inspect

## 1. A correction in the browser

Run `make start` and open http://127.0.0.1:4173. Edit the passage to `a b`. Set accuracy to zero and correction to Immediate. Press Run bot. The [planner](../web/core/plan.js) substitutes x, erases and retries at each position. The [editor](../web/editor.js) sees the initial key and only commits a pair on input. The [ledger](../web/core/ledger.js) ends with six insertions, three mistakes, three erasures and three correct graphemes. Compare raw and accepted WPM, then move the chart slider to see the count change.

## 2. The same character on two layouts

Edit the text to `ee`. Select Dvorak, press Practice and press the physical D key twice on a US keyboard. The [layout resolver](../web/core/layout.js) maps KeyD to e. Switch to QWERTY, restart and use E. The comparison table retains both runs while the prompt is unchanged. The Dvorak mapping uses a virtual edit, so the actor label reads Virtual practice.

## 3. A native composed action

Build the [AppKit view](../native/Desk.swift) on macOS and run a private passage through the [bridge](../lab/native.js).

```sh
make native
printf '%s\n' '{"text":"Café 👩🏽‍💻","options":{"accuracy":100,"speed":600}}' | node bin/tempo.js native --stdin
```

The output should report six correct graphemes. The registered key event carries the entire emoji cluster. The text storage delegate observes the resulting string and returns one insertion. Replacing the string with a newline in JSON leads to an unsupported input error before the editor starts.

## 4. A focus loss with an independent stop receipt

Run `make acceptance` from a clean checkout, then inspect `summary.json` in the revision-specific directory under `evidence/`. Read the [challenge](../lab/workload.js), [capture](../web/bench.js) and [replay](../verify/replay.js) together. After 23 edits, focus moves to the chart metric. The final insertion and blur are separate observations. The result preserves the partial prefix and reports focus loss. Run `make verify` and `node bin/tempo.js negative` to check the original and its altered copies. A fabricated completion fails even when its manifest is regenerated.
