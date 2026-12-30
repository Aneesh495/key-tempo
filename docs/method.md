# Measurement

The [workload](../lab/workload.js) uses original phrases. Its generated cases are a deterministic cross of six categories, five profiles, three accuracy settings and three correction policies. There are 180 passages per category. A unique suffix makes each passage distinct. The held-out passage is a separate fixed example with three layout switches and a forced focus change. Every run replays the complete set.

## Timing

The [scheduler](../web/core/pacing.js) uses absolute deadlines. Base spacing is 12,000 divided by requested WPM in milliseconds. The first event waits one interval. A burst redistributes time within a group. Jitter is a seeded uniform perturbation. Slowdown multiplies the interval after punctuation and before complex graphemes. Late events keep their original deadlines, with a stop after two seconds of lateness.

The receiver clock starts before the first key. Elapsed time ends at the last accepted edit. Initial and final timestamps are never replaced with a requested target duration. The AppKit bridge intersects the nine clock samples with the send and return bounds for each action. The midpoint of the surviving interval translates native timestamps into the sender's clock. The verifier checks the original native times, all nine samples, the exchange boundaries and the translated times. An empty interval stops the run.

Raw WPM counts received insertions, including mistakes and repairs. Accepted WPM counts surviving graphemes at the correct positions. Both use five graphemes per word. First-pass accuracy uses first attempts only. Corrected accuracy divides surviving matches by prompt length, or by the longer buffer if the user typed beyond the prompt. Exact match requires an identical full string.

The p95 is the nearest-rank 95th percentile across event samples. Drift measures sender lateness relative to deadlines. Receipt delay measures sender-to-edit latency. The unpaced stress test has no target spacing. Its drift measures the time to the next send after the preceding receipt. Sustained throughput includes browser calls, verification and inter-passage gaps. Pooled rates include only active passage time. When the first and last readings coincide in an unpaced run, the passage is flagged belowResolution. Its individual WPM fields are zero placeholders. The pooled rate uses all receipts and the actual sum of durations. A zero-duration group fails verification.

## Matched trials

Twelve paced correction trials use four texts, each with three policies. The verifier checks that the first attempts match exactly across the three policies. Their order rotates between passages. Each policy is scored with the same target speed, error positions, layout and pause settings. The summary preserves the resulting backspaces, raw and accepted WPM, exact matches and errors.

The separate Chromium keyboard sender uses key positions and explicit modifiers. It waits for the browser to finish each press. There are three trials each at 600, 900 and 1,200 WPM, followed by five unpaced repetitions of 120 graphemes. The sender records its own deadline, dispatch and return times. The receiver records actual keyboard and input events. For these trials p95 drift uses sender deadlines, and p95 round trip is the time spent waiting for a press. The browser's key-to-edit time is reported separately.

## Interpreting results

The fastest runs exercise an owned editor with synthetic events. The trusted keyboard control uses Chromium's automation input path at a human pace. A person can run the same exercise with Practice and export an aggregate comparison. Human observations require a consenting participant.

Exact-match intervals use Wilson's 95% interval. Corrected-accuracy intervals resample whole passages 1,000 times with a fixed seed. They describe variation in this workload. The generator, error policy and repeated fragments limit generalization. The five long repetitions bound what the tested browser and hardware handled during this run. The rapid keyboard trials exercise Chromium's trusted event interface through automation. A physical keyboard limit requires different equipment.

With no correction, some passages deliberately finish with errors. The verifier distinguishes a completed action plan from an exact match. A focused stop is a partial result and preserves its last accepted prefix. Every unsuccessful attempt stays visible in the original counts.
