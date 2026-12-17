// View layout with ELK (elkjs). Environment: Node or browser.

export const BOX_W = 214;
export const BOX_H = 62;
const GROUP_HEADER = 46;

const ROOT_OPTIONS = {
  'elk.algorithm': 'layered',
  'elk.hierarchyHandling': 'INCLUDE_CHILDREN',
  'elk.json.shapeCoords': 'ROOT',
  'elk.json.edgeCoords': 'ROOT',
  'elk.edgeRouting': 'ORTHOGONAL',
  'elk.spacing.nodeNode': '26',
  'elk.spacing.edgeNode': '18',
  'elk.spacing.edgeEdge': '12',
  'elk.layered.spacing.edgeNodeBetweenLayers': '24',
  'elk.layered.nodePlacement.strategy': 'NETWORK_SIMPLEX',
  'elk.layered.crossingMinimization.strategy': 'LAYER_SWEEP',
  'elk.padding': '[top=30,left=30,bottom=30,right=30]',
};

const labelWidth = (label) => label.length * 6 + 16;
const layerGap = (lines) => Math.max(56, ...lines.filter((line) => line.label).map((line) => labelWidth(line.label) + 28));
const packed = (ratio, gap) => ({ 'elk.algorithm': 'rectpacking', 'elk.aspectRatio': String(ratio), 'elk.spacing.nodeNode': String(gap) });

function toElk(node) {
  if (typeof node === 'string') return { id: node, width: BOX_W, height: BOX_H };
  return {
    id: node.id,
    children: node.nodes.map(toElk),
    layoutOptions: {
      'elk.padding': '[top=52,left=22,bottom=22,right=22]',
      ...(node.grid && packed(node.grid, 18)),
    },
  };
}

const r = (n) => Math.round(n);

/** Box positions, line routes as [x, y, x, y, …] and label positions of one view. */
export async function layoutView(elk, view, direction = 'RIGHT') {
  const out = await elk.layout({
    id: '__root',
    layoutOptions: {
      ...ROOT_OPTIONS,
      'elk.direction': direction,
      'elk.layered.spacing.nodeNodeBetweenLayers': String(direction === 'DOWN' ? 44 : layerGap(view.lines)),
      ...(view.grid && packed(view.grid, 28)),
    },
    children: view.nodes.map(toElk),
    edges: view.lines.map((l) => ({ id: l.id, sources: [l.from], targets: [l.to] })),
  });
  const nodes = {};
  const edges = {};
  const walk = (n, depth) => {
    for (const c of n.children ?? []) {
      const box = { x: r(c.x ?? 0), y: r(c.y ?? 0), w: r(c.width ?? BOX_W), h: r(c.height ?? BOX_H), depth };
      if (c.children?.length) box.group = 1;
      nodes[c.id] = box;
      walk(c, depth + 1);
    }
    for (const e of n.edges ?? []) {
      const s = e.sections?.[0];
      if (s) edges[e.id] = [s.startPoint, ...(s.bendPoints ?? []), s.endPoint].flatMap((p) => [r(p.x), r(p.y)]);
    }
  };
  walk(out, 0);
  const layout = { w: r(out.width ?? 0), h: r(out.height ?? 0), nodes, edges, labels: {} };
  layout.labels = placeLabels(view, layout);
  return layout;
}

/** Layouts of all views by view id: `wide` for desktop, `tall` for phone. */
export async function layoutAll(elk, bundle) {
  const layouts = { wide: {}, tall: {} };
  for (const view of bundle.maps.flatMap((map) => map.views)) {
    layouts.wide[view.id] = await layoutView(elk, view);
    layouts.tall[view.id] = await layoutView(elk, view, 'DOWN');
  }
  return layouts;
}

/** Label positions: longest line segment without box or label overlap. */
export function placeLabels(view, layout) {
  const taken = Object.values(layout.nodes).map((n) => ({ x: n.x, y: n.y, w: n.w, h: n.group ? GROUP_HEADER : n.h }));
  const hit = (b) => taken.some((t) => b.x < t.x + t.w && t.x < b.x + b.w && b.y < t.y + t.h && t.y < b.y + b.h);
  const spots = {};
  for (const line of view.lines) {
    const flat = layout.edges[line.id];
    if (!flat || !line.label) continue;
    const pts = [];
    for (let i = 0; i < flat.length; i += 2) pts.push({ x: flat[i], y: flat[i + 1] });
    const w = labelWidth(line.label), h = 18;
    const segs = pts.slice(1).map((b, i) => {
      const a = pts[i], horiz = Math.abs(a.y - b.y) < 0.5;
      return { a, b, horiz, score: Math.hypot(b.x - a.x, b.y - a.y) * (horiz ? 1.6 : 1) };
    }).filter((s) => !s.horiz || Math.abs(s.b.x - s.a.x) > w * 0.7).sort((p, q) => q.score - p.score);
    let pick = null;
    search: for (const s of segs) {
      for (const f of [0.5, 0.35, 0.65, 0.2, 0.8]) {
        const c = { x: s.a.x + (s.b.x - s.a.x) * f, y: s.a.y + (s.b.y - s.a.y) * f };
        const b = { x: c.x - w / 2, y: c.y - h / 2, w, h };
        if (!hit(b)) { pick = c; taken.push(b); break search; }
      }
    }
    if (!pick) {
      const m = Math.floor(pts.length / 2), a = pts[m - 1] ?? pts[m], b = pts[m];
      pick = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    }
    spots[line.id] = { x: r(pick.x), y: r(pick.y) };
  }
  return spots;
}
