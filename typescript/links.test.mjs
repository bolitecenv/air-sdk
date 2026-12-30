import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { openProjectLink, publicationDraft } from './index.ts';

const sample = JSON.parse(readFileSync(new URL('../protocols/links.json', import.meta.url)));
test('github project opens in AIR BASE', () => {
  assert.equal(openProjectLink(sample.github), sample.open);
});
test('only presentation fields enter a draft', () => {
  const hash = new URL(sample.draft).hash;
  assert.deepEqual(publicationDraft(hash + '&visibility=public&repo=private'), {
    manual: true, title: sample.title, description: sample.description,
  });
  assert.equal(publicationDraft('').manual, false);
});
