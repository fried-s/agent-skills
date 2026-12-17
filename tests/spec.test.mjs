import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MapError, checkLinks, normalise } from '../skills/interactive-maps/scripts/core/spec.mjs';

const records = { a: { name: 'A' }, b: { name: 'B' } };
const map = (view = {}, rest = {}) => ({
  title: 'Map', records, ...rest,
  views: [{ id: 'v', title: 'View', nodes: ['a', 'b'], lines: ['a -> b: data'], ...view }],
});
const flow = (steps) => ({ flows: [{ id: 'f', title: 'Flow', steps }] });

test('valid map', () => {
  const { views: [view] } = normalise(map(flow([{ go: 'b -> a', title: 'Response' }, { at: 'a', title: 'Storage' }])), 'm');
  assert.equal(view.id, 'm/v');
  assert.deepEqual(view.lines, [{ id: 'a--b', from: 'a', to: 'b', label: 'data' }]);
  assert.equal(view.flows[0].steps[0].line, 'a--b');
});

const invalid = {
  'empty file': [null, /not an object/],
  'unknown key': [map({ line: [] }), /unknown key "line"/],
  'missing view id': [map({ id: undefined }), /missing key "id"/],
  'missing record': [map({ nodes: ['a', 'b', 'constructor'] }), /"constructor" without record/],
  'duplicate box': [map({ nodes: ['a', 'b', 'a'] }), /duplicate box "a"/],
  'duplicate line': [map({ lines: ['a -> b', 'a -> b: data'] }), /duplicate line/],
  'invalid line': [map({ lines: ['a to b'] }), /invalid line/],
  'line end outside view': [map({ nodes: ['a'] }), /line end "b" not in view/],
  'empty group': [map({ nodes: ['b', { id: 'a', nodes: [] }] }), /empty group/],
  'group without nodes': [map({ nodes: ['b', { id: 'a' }] }), /missing key "nodes"/],
  'view without nodes': [map({ nodes: undefined, lines: [] }), /missing key "nodes"/],
  'flow without steps': [map(flow([])), /no steps/],
  'step without line': [map({ lines: [], ...flow([{ go: 'a -> b', title: 'Transfer' }]) }), /no line for/],
  'step with go and at': [map(flow([{ go: 'a -> b', at: 'a', title: 'Transfer' }])), /exactly one of/],
  'final punctuation': [map({ title: 'View of the system.' }), /sentence in title/],
  'two sentences': [map({ about: 'First part. Second part' }), /sentence in about/],
  'long subtitle': [map({}, { records: { ...records, a: { name: 'A', sub: 'one two three four five six seven' } } }), /sub over 6 words/],
  'empty field': [map({}, { records: { ...records, a: { name: 'A', fields: { Kind: null } } } }), /empty field "Kind"/],
};
for (const [name, [input, message]] of Object.entries(invalid)) {
  test(name, () => assert.throws(() => normalise(input, 'm'), (error) => error instanceof MapError && message.test(error.message)));
}

test('all problems in one error', () => {
  assert.throws(() => normalise(map({ title: 'A sentence.', line: [] }), 'm'), (error) => error.message.split('\n').length === 2);
});

test('broken view link', () => {
  assert.throws(() => checkLinks([normalise(map({ links: { a: 'x' } }), 'm')]), /"m\/x"/);
});

test('duplicate map id', () => {
  assert.throws(() => checkLinks([normalise(map(), 'm'), normalise(map(), 'm')]), /duplicate map id/);
});

test('direction and rows', () => {
  assert.throws(() => normalise(map({ direction: 'up' }), 'm'), /direction "up"/);
  assert.throws(() => normalise(map({ rows: 0 }), 'm'), /positive whole number/);
  const { views: [view] } = normalise(map({ direction: 'down', rows: 4 }), 'm');
  assert.deepEqual([view.direction, view.rows], ['down', 4]);
});
