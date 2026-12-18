import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { layoutAll, layoutView } from '../skills/interactive-maps/scripts/core/layout.mjs';
import { nodeIds } from '../skills/interactive-maps/scripts/core/spec.mjs';

const load = createRequire(new URL('../skills/interactive-maps/scripts/build-map.mjs', import.meta.url));
const ELK = load('elkjs/lib/elk.bundled.js');
const fit = ({ w, h }) => Math.min(366 / w, 700 / h);

async function checkPortrait(view) {
  const elk = new ELK();
  const records = Object.fromEntries(nodeIds(view.nodes).map(id => [id, { name: `Delivery option ${id}` }]));
  const original = structuredClone(view);
  const { wide, tall } = await layoutAll(elk, { maps: [{ records, views: [view] }] });
  const portrait = await layoutView(elk, { ...view, mobile: true, grid: view.grid && 0.44 }, records, 'DOWN');
  assert.deepEqual(view, original);
  assert.deepEqual(wide[view.id], await layoutView(elk, view, records, 'DOWN'));
  assert.ok(fit(tall[view.id]) > fit(portrait));
  assert.deepEqual(Object.keys(tall[view.id].nodes).sort(), Object.keys(records).sort());
  for (const line of view.lines) assert.ok(tall[view.id].edges[line.id]?.length >= 4);
}

test('branching walkthroughs keep their exits without drifting across a phone', async () => {
  const nodes = ['start', 'input', 'a', 'stop1', 'b', 'stop2', 'c', 'stop3', 'd', 'stop4', 'pick', 'pack', 'send'];
  const pairs = ['start input', 'input a', 'a stop1', 'a b', 'b stop2', 'b c', 'c stop3', 'c d', 'd pick', 'd stop4', 'pick pack', 'pack send'];
  const lines = pairs.map(id => {
    const [from, to] = id.split(' ');
    return { id, from, to };
  });
  await checkPortrait({ id: 'orders', nodes, links: {}, lines, direction: 'down', flows: [{ id: 'ship' }] });
});

test('portrait packing also works inside a grid of folders', async () => {
  const folders = [3, 19, 6, 7, 4].map((count, i) => ({
    id: `folder${i}`, grid: 1.5, nodes: Array.from({ length: count }, (_, j) => `item${i}-${j}`),
  }));
  const nodes = [{ id: 'catalog', nodes: folders, grid: 1.5 }];
  await checkPortrait({ id: 'inventory', nodes, links: {}, lines: [], grid: 1.5, direction: 'down' });
});
