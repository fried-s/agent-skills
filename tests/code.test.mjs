import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { embedCode, findSymbol } from '../skills/interactive-maps/scripts/code.mjs';

const python = '@cache\ndef load(\n    key,\n) -> str:\n    text = read(key)\n\n    return text\n\n\ndef loader():\n    pass';
const script = 'const limit = 5;\nexport async function load({ key }) {\n  if (key) {\n    return 1;\n  }\n}\n\nexport const save = (x) => {\n  load(x);\n};\nload(1);';
const sql = 'create table if not exists orders (\n  id uuid\n);\ncreate table order_lines (\n  id uuid\n);';

test('definition ranges', () => {
  assert.deepEqual(findSymbol(python, 'load'), { from: 1, to: 7 });
  assert.deepEqual(findSymbol(python, 'loader'), { from: 10, to: 11 });
  assert.deepEqual(findSymbol(script, 'load'), { from: 2, to: 6 });
  assert.deepEqual(findSymbol(script, 'save'), { from: 8, to: 10 });
  assert.deepEqual(findSymbol(script, 'limit'), { from: 1, to: 1 });
  assert.deepEqual(findSymbol(sql, 'orders'), { from: 1, to: 3 });
  assert.deepEqual(findSymbol(sql, 'order_lines'), { from: 4, to: 6 });
  assert.equal(findSymbol(python, 'missing'), null);
});

function project(files) {
  const root = join(mkdtempSync(join(tmpdir(), 'maps-')), 'project');
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  return root;
}
const maps = (Code) => [{ id: 'm', records: { a: { name: 'A', fields: { Code } } }, views: [] }];

test('embedded files', () => {
  const root = project({ 'app/a.py': python, 'app/b.js': script, 'app/.env': 'X=1', 'app/node_modules/c.js': '1' });
  const { files, refs } = embedCode(maps('app, app/a.py#load, app/b.js#L2-L3'), root);
  assert.deepEqual(Object.keys(files), ['app/a.py', 'app/b.js']);
  assert.deepEqual(refs.app, [{ path: 'app/a.py' }, { path: 'app/b.js' }]);
  assert.deepEqual(refs['app/a.py#load'], [{ path: 'app/a.py', from: 1, to: 7, symbol: 'load' }]);
  assert.deepEqual(refs['app/b.js#L2-L3'], [{ path: 'app/b.js', from: 2, to: 3 }]);
});

test('rejected references', () => {
  const root = project({ 'a.py': python, '.env': 'X=1', 'key.txt': `AKIA${'A'.repeat(16)}`, '../outside.py': '1' });
  symlinkSync('../outside.py', join(root, 'link.py'));
  const cases = {
    'none.py': /not in code_root/, '../outside.py': /outside code_root/, 'link.py': /outside code_root/,
    'a.py#missing': /no definition/, 'a.py#L1-L99': /outside file/, '.env': /secret file/, 'key.txt': /secret in file/,
  };
  for (const [ref, message] of Object.entries(cases)) assert.throws(() => embedCode(maps(ref), root), message, ref);
});
