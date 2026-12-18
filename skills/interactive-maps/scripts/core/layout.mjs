// View layout with ELK (elkjs). Environment: Node or browser.

const BOX_W = { min: 184, max: 300 };
const BOX_H = 64;
const ROW_H = 22;
const PHONE = { w: 366, h: 700 };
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
  'elk.layered.cycleBreaking.strategy': 'MODEL_ORDER',
  'elk.layered.considerModelOrder.strategy': 'NODES_AND_EDGES',
  'elk.layered.crossingMinimization.strategy': 'LAYER_SWEEP',
  'elk.padding': '[top=30,left=30,bottom=30,right=30]',
};

const labelWidth = (label) => label.length * 6 + 16;
const layerGap = (lines) => Math.max(56, ...lines.filter((line) => line.label).map((line) => labelWidth(line.label) + 28));
const packed = (ratio, gap) => ({ 'elk.algorithm': 'rectpacking', 'elk.aspectRatio': String(ratio), 'elk.spacing.nodeNode': String(gap) });

/** Text width estimate, independent of the installed font. */
const textWidth = (text, size) => size * [...String(text ?? '')].reduce((sum, c) => sum + (/[\siljtf.,:'|()]/.test(c) ? 0.34 : /[A-Zmw@]/.test(c) ? 0.74 : 0.58), 0);

/** One box width per view, from the longest text. */
function boxWidth(view, records, ids) {
  const widths = ids.map((id) => {
    const record = records[id];
    const actions = (view.links[id] ? 1 : 0) + (record.fields?.Code ? 1 : 0);
    const icons = 74 + (actions && 9 + 29 * actions);
    const rows = view.rows ? (record.rows?.items ?? []).slice(0, view.rows) : [];
    return Math.max(
      icons + Math.max(textWidth(record.name, 14), textWidth(record.sub, 12)),
      ...rows.map((row) => 48 + textWidth(row.name, 12.5) + textWidth(row.type, 12)),
    );
  });
  return Math.round(Math.min(BOX_W.max, Math.max(BOX_W.min, ...widths)));
}

function boxHeight(view, record) {
  const count = view.rows ? record.rows?.items?.length ?? 0 : 0;
  if (!count) return BOX_H;
  return BOX_H + 12 + ROW_H * (Math.min(count, view.rows) + (count > view.rows ? 1 : 0));
}

const leaves = (nodes) => nodes.flatMap((node) => (typeof node === 'string' ? [node] : leaves(node.nodes)));

function toElk(node, view, records, width) {
  if (typeof node === 'string') return { id: node, width, height: boxHeight(view, records[node]) };
  const header = 90 + textWidth(records[node.id].name, 13) + textWidth(records[node.id].sub, 12);
  return {
    id: node.id,
    children: node.nodes.map((child) => toElk(child, view, records, width)),
    layoutOptions: {
      'elk.padding': '[top=54,left=22,bottom=22,right=22]',
      'elk.nodeSize.constraints': 'MINIMUM_SIZE',
      'elk.nodeSize.minimum': `(${Math.round(Math.min(header, 420))}, 0)`,
      ...(node.grid && packed(node.grid, 18)),
    },
  };
}

const r = (n) => Math.round(n);

/** Box positions, line routes as [x, y, x, y, …] and label positions of one view. */
export async function layoutView(elk, view, records, direction = 'RIGHT') {
  const dense = view.lines.length > 35;
  const width = Math.min(dense ? 218 : view.mobile ? 205 : BOX_W.max, boxWidth(view, records, leaves(view.nodes)));
  const out = await elk.layout({
    id: '__root',
    layoutOptions: {
      ...ROOT_OPTIONS,
      'elk.direction': direction,
      'elk.layered.nodePlacement.strategy': view.placement ?? 'NETWORK_SIMPLEX',
      'elk.layered.spacing.nodeNodeBetweenLayers': String(direction === 'DOWN' ? 52 : layerGap(view.lines)),
      ...(dense && { 'elk.spacing.edgeEdge': '6', 'elk.spacing.nodeNode':'16',
        'elk.layered.spacing.nodeNodeBetweenLayers': '30', 'elk.layered.spacing.edgeEdgeBetweenLayers':'7',
        'elk.layered.cycleBreaking.strategy':'GREEDY' }),
      ...(view.grid && packed(view.grid, 28)),
    },
    children: view.nodes.map((node) => toElk(node, view, records, width)),
    edges: view.lines.map((l) => ({ id: l.id, sources: [l.from], targets: [l.to] })),
  });
  const nodes = {};
  const edges = {};
  const walk = (n, depth) => {
    for (const c of n.children ?? []) {
      const box = { x: r(c.x ?? 0), y: r(c.y ?? 0), w: r(c.width ?? 0), h: r(c.height ?? 0), depth };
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

const phoneScale = (layout) => Math.min(PHONE.w / layout.w, PHONE.h / layout.h);

// A chain of decisions can drift sideways by one column per exit. A nested
// grid can stay landscape even after its outer grid switches to portrait.
function portraitAlternative(view) {
  if (!view.grid && view.flows?.length && new Set(view.lines.map(line => line.from)).size < view.lines.length) {
    return { ...view, placement: 'SIMPLE' };
  }
  const [parent] = view.nodes;
  if (view.grid && view.nodes.length === 1 && parent.grid && parent.nodes.every(group => group.grid)) {
    const nodes = parent.nodes.map(group => ({ ...group, grid: 1 }));
    return { ...view, nodes: [{ ...parent, grid: 0.45, nodes }] };
  }
  return null;
}

/** Layouts of all views by view id: `wide` for desktop, `tall` for phone, with the direction of the largest scale. */
export async function layoutAll(elk, bundle) {
  const layouts = { wide: {}, tall: {} };
  for (const { records, views } of bundle.maps) for (const original of views) {
    // Switching language must not change the camera or leave longer labels
    // on top of a component. Reserve space for both before routing.
    const lines = original.lines.map(line => {
      const label = bundle.explorer?.translations?.[line.label];
      return label && label.length > line.label?.length ? { ...line, label } : line;
    });
    const view = { ...original, lines };
    const right = await layoutView(elk, view, records, 'RIGHT');
    const down = await layoutView(elk, view, records, 'DOWN');
    layouts.wide[view.id] = view.direction === 'down' ? down : right;
    const mobile = { ...view, mobile: true, grid: view.grid && 0.44 };
    const portrait = await layoutView(elk, mobile, records, 'DOWN');
    const landscape = await layoutView(elk, mobile, records, 'RIGHT');
    let best = phoneScale(landscape) > phoneScale(portrait) ? landscape : portrait;
    const alternative = phoneScale(best) < 0.5 && portraitAlternative(mobile);
    if (alternative) {
      const candidate = await layoutView(elk, alternative, records, 'DOWN');
      if (phoneScale(candidate) > phoneScale(best)) best = candidate;
    }
    layouts.tall[view.id] = best;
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
