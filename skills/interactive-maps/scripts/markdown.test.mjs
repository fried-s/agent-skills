import assert from 'node:assert/strict';
import test from 'node:test';
import { previews } from './markdown.mjs';

test('Markdown is readable without loading active or remote content', () => {
  const source = '# Rules\n\n- `item`\n\n<script>alert(1)</script>\n\n![logo](https://example.org/track)\n\n[link](https://example.org/)';
  const files = { 'docs/RULES.MD': source, 'app.ts': 'const x = 1;' };
  const result = previews(files);
  assert.deepEqual(Object.keys(result), ['docs/RULES.MD']);
  const html = result['docs/RULES.MD'];
  assert.match(html, /<h1>Rules<\/h1>/);
  assert.match(html, /<code>item<\/code>/);
  assert.doesNotMatch(html, /<script|<img|href=|src=/);
  assert.equal(files['docs/RULES.MD'], source);
});
