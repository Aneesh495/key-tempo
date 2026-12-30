# Operator runbook

Use Node 24.21.0. A local browser and Node are sufficient for ordinary practice. The benchmark needs the pinned Chromium shell from `make bootstrap`. The native bridge needs the macOS SDK and Swift. The release checks Linux, macOS and Windows independently.

## Start and stop

Start with `make start`. Open the loopback URL printed by the server. Escape stops a run. Moving focus or changing the selection also stops it. Clear session removes the active custom passage and study. Close the tab and interrupt the server with Ctrl+C to end local practice.

The UI exposes local voices only. If no matching local voice is installed, select Off. Touch mode uses the on-screen pad. The one-hand layout mirrors the other side of the row with Alt. Physical IME composition, held-key repeats and selection replacement stop the run. Use the bot or touch mode for composed clusters.

## Voluntary slow control

Choose Slow comparison. Press Start practice and type the fixed phrase at roughly one key every 600 ms. Backspace is allowed. Finish the phrase, then select Run bot and Download study. Check the exported file with `node bin/tempo.js verify-study /path/to/key-tempo-study.json`. The verifier requires a complete pair of runs. It reports whether the participant completed the passage at 30 WPM or slower. It verifies timing and match classifications from the file. A person must supply the observations. Clear session removes any unfinished run. The public benchmark does not import or publish this download.

## Recovery

If port 4173 is busy, close the previous lab server or call `listen` with a different loopback port. A stale prompt, clipboard operation, interrupted edit or missing receipt leaves only the verified prefix. Restart from the original passage with a fresh iteration.

A dirty source check blocks acceptance. Use a clean checkout of the intended revision. A completed campaign is immutable by default. For a second measurement use a separate checkout. If an individual case fails, inspect its private failure record under `evidence/.failed-*`. An interrupted capture without a published directory has no verified result.

For a missing native binary, rebuild with `make native`. If a window loses focus, start a new run. Do not grant accessibility or global keyboard permissions. A nonzero CLI exit indicates an invalid request, interrupted run or failed check.

## Verification

Use `node bin/tempo.js verify /path/to/evidence` with the source at the exact tagged revision. Set `KEY_TEMPO_REVISION` to the full release SHA to pin the expected identity. The verifier checks the executable tree and workload digest. The SHA-256 release manifest covers the downloaded archives. Replay detects inconsistent data and does not authenticate an arbitrary computer's clock.
