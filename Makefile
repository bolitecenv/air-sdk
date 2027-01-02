.PHONY: test
test:
	docker run --rm -v "$(CURDIR):/source:ro" rust:1-bookworm bash -ec 'cp -R /source/{schemas,rust} /tmp/; cargo test --locked --manifest-path /tmp/rust/Cargo.toml'
	docker run --rm -v "$(CURDIR):/source:ro" node:22-alpine node --experimental-strip-types --test /source/typescript/links.test.mjs /source/typescript/publication.test.mjs /source/typescript/tool.test.mjs
