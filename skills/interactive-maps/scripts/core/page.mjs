// HTML page assembly: viewer, maps, layouts and icons as a gzip payload.

/** Icons of the viewer interface. */
export const UI_ICONS = [
  'map', 'layers', 'workflow', 'filter', 'play', 'pause', 'chevron-left', 'chevron-right', 'x', 'plus', 'minus',
  'maximize', 'sun', 'moon', 'panel-left', 'arrow-down-right', 'arrow-right', 'arrow-left', 'corner-down-right',
  'box', 'search', 'download', 'code', 'file-code', 'file-text', 'copy', 'check', 'external-link', 'wrap-text', 'chevron-down',
];

const pascal = (name) => name.replace(/(^|-)([a-z0-9])/g, (_, __, c) => c.toUpperCase());
const attr = (v) => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** Icon names of the maps and the viewer. */
export function iconNames(bundle) {
  const names = new Set(UI_ICONS);
  for (const map of bundle.maps) {
    names.add(map.icon ?? 'map');
    for (const rec of Object.values(map.records)) if (rec.icon) names.add(rec.icon);
  }
  return [...names].sort();
}

/** SVG markup per icon from Lucide `icons`. Unknown names omitted. */
export function iconMarkup(icons, names) {
  const out = {};
  for (const name of names) {
    const node = icons[pascal(name)];
    if (!node) continue;
    out[name] = node.map(([tag, attrs]) => `<${tag} ${Object.entries(attrs).map(([k, v]) => `${k}="${attr(v)}"`).join(' ')}/>`).join('');
  }
  return out;
}

export async function gzipBase64(text) {
  const stream = new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'));
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

/** HTML page. `start`, embedded pages only: { embedded: true, hash, theme, play }. */
export async function buildPage(template, { bundle, layouts, icons }, start = null) {
  const payload = await gzipBase64(JSON.stringify({ ...bundle, layouts, icons }));
  const title = String(bundle.title ?? 'Maps').replace(/</g, '&lt;');
  const parts = [
    ['/*MAP_PAYLOAD*/""', JSON.stringify(payload)],
    ['/*MAP_START*/null', JSON.stringify(start).replace(/</g, '\\u003c')],
    ['<title>Maps</title>', `<title>${title}</title>`],
  ];
  let page = template;
  for (const [marker, value] of parts) {
    if (!page.includes(marker)) throw new Error(`viewer.html has no ${marker}`);
    page = page.replace(marker, () => value);
  }
  return page;
}
