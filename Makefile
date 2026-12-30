.PHONY: bootstrap demo start test native acceptance verify release
bootstrap:
	npm ci --ignore-scripts --no-audit --no-fund
	node node_modules/playwright-core/cli.js install chromium --only-shell

demo:
	node bin/tempo.js demo

start:
	node bin/serve.js

test:
	node --test --test-concurrency=4

native:
	node bin/buildnative.js

acceptance:
	node bin/tempo.js acceptance

verify:
	node bin/tempo.js verify

release:
	node bin/release.js stage $(STAGE)
