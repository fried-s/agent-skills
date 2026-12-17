// Map validation and normalisation. Format: ../../references/map-format.md

export class MapError extends Error {}

const SHAPES = {
  map: { required: ['title', 'records', 'views'], optional: ['id', 'icon', 'about'] },
  record: { required: ['name'], optional: ['sub', 'icon', 'about', 'badge', 'fields', 'rows'] },
  rows: { required: ['items'], optional: ['title'] },
  row: { required: ['name'], optional: ['type', 'note', 'code'] },
  view: { required: ['id', 'title', 'nodes'], optional: ['about', 'lines', 'links', 'flows', 'grid', 'direction', 'rows'] },
  group: { required: ['id', 'nodes'], optional: ['grid'] },
  flow: { required: ['id', 'title', 'steps'], optional: ['about'] },
  step: { required: ['title'], optional: ['go', 'at', 'about', 'code'] },
};
const WORD_LIMITS = { name: 6, title: 8, sub: 6, about: 20, note: 10 };
const LABEL_WORDS = 3;
const DIRECTIONS = ['right', 'down'];
const SENTENCE = /[.!?]$|[.!?]\s+\p{Lu}/u;
const LINE = /^\s*([\w.:-]+)\s*->\s*([\w.:-]+)\s*(?::\s*(.+))?$/;

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const repeated = (values) => [...new Set(values.filter((value, i) => values.indexOf(value) !== i))];

export function parseLine(text) {
  const match = LINE.exec(String(text));
  return match && { from: match[1], to: match[2], label: match[3] ?? null };
}

/** Path list of a `Code` or `Docs` field. */
export const paths = (value) => String(value ?? '').split(',').map((path) => path.trim()).filter(Boolean);

/** Box ids of a view, groups included, depth first. */
export function nodeIds(nodes) {
  return nodes.flatMap((node) => (isObject(node) ? [node.id, ...nodeIds(node.nodes ?? [])] : [node]));
}

/** Validated map in viewer format. MapError with the full problem list on failure. */
export function normalise(raw, mapId) {
  const errors = [];
  const fail = (path, message) => errors.push(`${[mapId, ...path].join('/')}: ${message}`);

  const checkText = (path, key, value, limit) => {
    const text = String(value).trim();
    if (SENTENCE.test(text)) fail(path, `sentence in ${key}, noun phrase required: "${text}"`);
    if (text.split(/\s+/).length > limit) fail(path, `${key} over ${limit} words: "${text}"`);
  };
  const check = (path, kind, item) => {
    if (!isObject(item)) { fail(path, `${kind} is not an object`); return false; }
    const { required, optional } = SHAPES[kind];
    for (const key of required) if (item[key] == null) fail(path, `missing key "${key}"`);
    for (const key of Object.keys(item)) if (![...required, ...optional].includes(key)) fail(path, `unknown key "${key}"`);
    for (const [key, limit] of Object.entries(WORD_LIMITS)) if (item[key] != null) checkText(path, key, item[key], limit);
    return true;
  };
  const list = (path, key, value) => {
    if (value == null) return [];
    if (Array.isArray(value)) return value;
    fail(path, `"${key}" is not a list`);
    return [];
  };
  const unique = (path, kind, values) => {
    for (const value of repeated(values)) fail(path, `duplicate ${kind} "${value}"`);
  };

  if (!check([], 'map', raw)) throw new MapError(errors.join('\n'));
  const records = isObject(raw.records) ? raw.records : {};
  for (const [id, record] of Object.entries(records)) {
    const path = ['records', id];
    if (!check(path, 'record', record)) continue;
    for (const [key, value] of Object.entries(record.fields ?? {})) {
      if (value == null) fail(path, `empty field "${key}" (unquoted comma inside {...})`);
    }
    if (record.rows != null && check([...path, 'rows'], 'rows', record.rows)) {
      list(path, 'items', record.rows.items).forEach((row, i) => check([...path, 'rows', i + 1], 'row', row));
    }
  }

  const checkNodes = (path, nodes) => {
    for (const node of list(path, 'nodes', nodes)) {
      if (!isObject(node)) continue;
      if (check([...path, node.id ?? 'group'], 'group', node)) checkNodes([...path, node.id], node.nodes);
      if (Array.isArray(node.nodes) && !node.nodes.length) fail([...path, node.id], 'empty group');
    }
  };

  const normaliseView = (view, i) => {
    const path = [view?.id ?? `view ${i + 1}`];
    if (!check(path, 'view', view)) return null;
    if (view.direction != null && !DIRECTIONS.includes(view.direction)) fail(path, `direction "${view.direction}", expected ${DIRECTIONS.join(' or ')}`);
    if (view.rows != null && !(Number.isInteger(view.rows) && view.rows > 0)) fail(path, 'rows: positive whole number required');
    checkNodes(path, view.nodes);
    const ids = nodeIds(Array.isArray(view.nodes) ? view.nodes : []);
    if (!ids.length) fail(path, 'no boxes');
    unique(path, 'box', ids);
    for (const id of ids) if (!Object.hasOwn(records, id)) fail(path, `box "${id}" without record`);

    const lines = [];
    for (const text of list(path, 'lines', view.lines)) {
      const line = parseLine(text);
      if (!line) { fail(path, `invalid line ${JSON.stringify(text)}, expected "from -> to: label"`); continue; }
      for (const end of [line.from, line.to]) if (!ids.includes(end)) fail(path, `line end "${end}" not in view`);
      if (line.label) checkText(path, 'line label', line.label, LABEL_WORDS);
      lines.push({ id: `${line.from}--${line.to}`, ...line });
    }
    unique(path, 'line', lines.map((line) => line.id));

    const links = {};
    for (const [box, target] of Object.entries(view.links ?? {})) {
      if (!ids.includes(box)) fail(path, `link source "${box}" not in view`);
      links[box] = String(target).includes('/') ? target : `${mapId}/${target}`;
    }

    const normaliseStep = (flowPath) => (step, n) => {
      const stepPath = [...flowPath, n + 1];
      if (!check(stepPath, 'step', step)) return null;
      const text = { title: step.title, about: step.about ?? null, ...(step.code && { code: String(step.code) }) };
      if ((step.go == null) === (step.at == null)) { fail(stepPath, 'exactly one of "go" and "at" required'); return null; }
      if (step.at != null) {
        if (!ids.includes(step.at)) fail(stepPath, `box "${step.at}" not in view`);
        return { at: step.at, ...text };
      }
      const move = parseLine(step.go);
      const line = move && (lines.find((l) => l.from === move.from && l.to === move.to) ?? lines.find((l) => l.from === move.to && l.to === move.from));
      if (!line) { fail(stepPath, `no line for "${step.go}"`); return null; }
      return { from: move.from, to: move.to, line: line.id, ...text };
    };
    const flows = list(path, 'flows', view.flows).map((flow, n) => {
      const flowPath = [...path, flow?.id ?? `flow ${n + 1}`];
      if (!check(flowPath, 'flow', flow)) return null;
      const steps = list(flowPath, 'steps', flow.steps).map(normaliseStep(flowPath));
      if (!steps.length) fail(flowPath, 'no steps');
      return { id: flow.id, title: flow.title, about: flow.about ?? null, steps };
    });
    unique(path, 'flow', flows.map((flow) => flow?.id));

    return {
      id: `${mapId}/${view.id}`, map: mapId, title: view.title, about: view.about ?? null,
      nodes: view.nodes, lines, links, flows,
      ...Object.fromEntries(['grid', 'direction', 'rows'].filter((key) => view[key]).map((key) => [key, view[key]])),
    };
  };
  const views = list([], 'views', raw.views).map(normaliseView);
  if (!views.length) fail([], 'no views');
  unique([], 'view', views.map((view) => view?.id));

  if (errors.length) throw new MapError(errors.join('\n'));
  return { id: mapId, title: raw.title, icon: raw.icon ?? 'map', about: raw.about ?? null, records, views };
}

/** Link targets across maps, and the parent of each view for the breadcrumb. */
export function checkLinks(maps) {
  const errors = repeated(maps.map((map) => map.id)).map((id) => `duplicate map id "${id}"`);
  const viewIds = new Set(maps.flatMap((map) => map.views.map((view) => view.id)));
  for (const map of maps) {
    const [root] = map.views;
    const parents = new Map();
    for (const view of map.views) for (const [box, target] of Object.entries(view.links)) {
      if (!viewIds.has(target)) errors.push(`${view.id}: link target "${target}" of "${box}" does not exist`);
      if (target.startsWith(`${map.id}/`) && ![view.id, root.id].includes(target) && !parents.has(target)) parents.set(target, view.id);
    }
    for (const view of map.views) view.parent = parents.get(view.id) ?? null;
  }
  if (errors.length) throw new MapError(errors.join('\n'));
}
