# Prerelease procedure

The portable and macOS archives ship with independent Linux, Windows and macOS receipt bundles. The portable archive comes from the tagged Git tree. The macOS arm64 archive adds the AppKit executable built on the machine that ran the native trials. SHA256SUMS covers all downloadable payloads.

1. Confirm the pushed main tip, tag, owner and visibility. Create a prerelease draft on the verified tag. The [portable staging workflow](../.github/workflows/release.yml) runs only on an explicit dispatch for that tag. It checks the draft, runs Linux acceptance and attaches the portable archive and Linux evidence.
2. Clone the tag into a fresh directory. On arm64 macOS run `make bootstrap`, `make native`, `make test`, `make acceptance` and `make verify`. Download the tag's `windows-replay` artifact into `/path/to/temp/windows` with its revision directory intact. Run `make release STAGE=/path/to/temp` to stage the native archive, evidence, semantic controls and notes. The staging script checks the native digest and the hosted commit before writing.
3. Download the two hosted draft assets into the same stage directory. Run `node bin/release.js manifest /path/to/temp`. Upload the remaining assets, publish the draft with the measured notes, and check the hosted tag and asset digests.
4. Download the published assets to a second empty directory. Run `node bin/release.js verify /path/to/downloads` in the tagged checkout. Unpack both archives separately, run their demos and replay all three bundles. Retain the raw evidence in the release and remove the temporary builds.

A changed tag, failed test, mismatched native binary or missing evidence blocks publication. A prerelease retains the open gates for a human control, the authorized target, platform coverage and the source-size requirement.
