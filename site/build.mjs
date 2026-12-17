// Builds docs/ (GitHub Pages) from template.html, the maps and the skill's own tools.
//   npm install --prefix skills/interactive-maps/scripts && node site/build.mjs
import { copyFileSync, readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { basename, resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..');
const SKILL = resolve(ROOT, 'skills/interactive-maps');
const need = createRequire(resolve(SKILL, 'scripts/build-map.mjs'));
const { parse } = need('yaml');
const { icons } = need('lucide');
const ELK = need('elkjs/lib/elk.bundled.js');
const tool = (name) => import(pathToFileURL(resolve(SKILL, 'scripts/core', name)));
const { normalise, checkLinks } = await tool('spec.mjs');
const { layoutAll } = await tool('layout.mjs');
const { buildPage, iconMarkup, iconNames } = await tool('page.mjs');

const read = (path) => readFileSync(resolve(ROOT, path), 'utf8');
const config = parse(read('site/maps/config.yaml'));
const maps = ['site/maps/skill.yaml', 'site/maps/web-page.yaml', 'skills/interactive-maps/examples/web-shop.yaml']
  .map((file) => normalise(parse(read(file)), basename(file, '.yaml')));
checkLinks(maps);
const bundle = { title: config.title, accent: config.accent, codeUrl: null, filters: config.filters, tones: null, built: null, maps };
const marks = iconMarkup(icons, iconNames(bundle));
const viewer = read('skills/interactive-maps/assets/viewer.html');

const start = { embedded: true, hash: 'v=skill/overview', theme: 'light' };
const layouts = await layoutAll(new ELK(), bundle);
const openSidebar = 'if (innerWidth > 1100) document.body.classList.add("side-open");';
const page = (options) => buildPage(options ? viewer.replace(openSidebar, '') : viewer, { bundle, layouts, icons: marks }, options);
const [embed, full] = [await page(start), await page(null)];

const font = (name) => readFileSync(resolve(HERE, 'fonts', name)).toString('base64');
const fill = { SERIF: font('instrument-serif.woff2'), SANS: font('inter.woff2') };
let html = read('site/template.html');
for (const [key, value] of Object.entries(fill)) {
  if (!html.includes(`{{${key}}}`)) throw new Error(`template.html has no {{${key}}}`);
  html = html.replace(`{{${key}}}`, () => value);
}
const out = resolve(ROOT, 'docs');
mkdirSync(out, { recursive: true });
writeFileSync(resolve(out, 'index.html'), html);
writeFileSync(resolve(out, 'maps.html'), full);
writeFileSync(resolve(out, 'embed.html'), embed);
writeFileSync(resolve(out, '.nojekyll'), '');
copyFileSync(resolve(HERE, 'icon.svg'), resolve(out, 'icon.svg'));
rmSync(resolve(out, 'interactive-maps.zip'), { force: true });
execFileSync('zip', ['-qrX', resolve(out, 'interactive-maps.zip'), 'interactive-maps', '-x', '*/node_modules/*', '*/package-lock.json'], { cwd: resolve(ROOT, 'skills') });
console.log(`docs/index.html ${Math.round(html.length / 1024)} KB, docs/maps.html ${Math.round(full.length / 1024)} KB`);
