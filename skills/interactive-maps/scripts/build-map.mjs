#!/usr/bin/env node
// Map files (YAML or JSON) to one self-contained HTML file.

import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { parse } from 'yaml';
import { embedCode } from './code.mjs';
import { MapError, checkLinks, normalise } from './core/spec.mjs';

const USAGE = `Usage: node build-map.mjs <map files> [options]

  --config <file>  Title, accent, code_root, code_url, filters, tones
  --out <file>     HTML output (default: maps.html)
  --json <file>    JSON export of the validated maps
  --check          Validation only, code references included
  --help           Usage`;
const VIEWER = resolve(dirname(fileURLToPath(import.meta.url)), '../assets/viewer.html');
const CONFIG_KEYS = ['title', 'accent', 'code_root', 'code_url', 'filters', 'tones'];
const TONES = ['external', 'infra', 'data', 'app'];

function exit(message, code = 1) {
  console.error(message);
  process.exit(code);
}

function options() {
  const option = (type) => ({ type });
  try {
    const { values, positionals } = parseArgs({
      allowPositionals: true,
      options: { config: option('string'), out: option('string'), json: option('string'), check: option('boolean'), help: option('boolean') },
    });
    return { out: 'maps.html', ...values, files: positionals };
  } catch (error) {
    return exit(`${error.message}\n\n${USAGE}`, 2);
  }
}

/** YAML parser for both formats: JSON as a YAML subset. */
function read(file) {
  try {
    return parse(readFileSync(file, 'utf8'));
  } catch (error) {
    throw new MapError(`${file}: ${error.message}`);
  }
}

function readConfig(file) {
  const config = (file && read(file)) || {};
  const errors = [
    ...Object.keys(config).filter((key) => !CONFIG_KEYS.includes(key)).map((key) => `unknown key "${key}"`),
    ...Object.entries(config.tones ?? {}).filter(([, tone]) => !TONES.includes(tone)).map(([kind, tone]) => `unknown tone "${tone}" for "${kind}"`),
  ];
  if (errors.length) throw new MapError(errors.map((error) => `${file}: ${error}`).join('\n'));
  return config;
}

/** All problems of all inputs in one error. */
function load({ files, config: configFile }) {
  const problems = [];
  const attempt = (action) => {
    try { return action(); } catch (error) {
      if (!(error instanceof MapError)) throw error;
      problems.push(error.message);
      return null;
    }
  };
  const config = attempt(() => readConfig(configFile));
  const maps = files.map((file) => attempt(() => {
    const raw = read(file);
    return normalise(raw, String(raw?.id ?? basename(file, extname(file))));
  }));
  if (!problems.length) attempt(() => checkLinks(maps));
  const code = !problems.length && config.code_root
    ? attempt(() => embedCode(maps, resolve(dirname(configFile), config.code_root)))
    : null;
  if (problems.length) exit(`Invalid maps\n${problems.join('\n')}`);
  return { config, maps, code };
}

function commit(cwd) {
  try {
    return execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return '';
  }
}

function write(file, content) {
  mkdirSync(dirname(resolve(file)), { recursive: true });
  writeFileSync(file, content);
}

async function render(bundle) {
  const [{ default: ELK }, { icons }, { layoutAll }, { buildPage, iconMarkup, iconNames }] = await Promise.all([
    import('elkjs/lib/elk.bundled.js'), import('lucide'), import('./core/layout.mjs'), import('./core/page.mjs'),
  ]);
  const names = iconNames(bundle);
  const markup = iconMarkup(icons, names);
  const missing = names.filter((name) => !markup[name]);
  if (missing.length) console.warn(`Unknown Lucide icons: ${missing.join(', ')}`);
  return buildPage(readFileSync(VIEWER, 'utf8'), { bundle, layouts: await layoutAll(new ELK(), bundle), icons: markup });
}

const opts = options();
if (opts.help) { console.log(USAGE); process.exit(0); }
if (!opts.files.length) exit(USAGE, 2);

const { config, maps, code } = load(opts);
const bundle = {
  title: config.title ?? (maps.length === 1 ? maps[0].title : 'Maps'),
  accent: config.accent ?? null,
  codeUrl: config.code_url ?? null,
  filters: config.filters ?? null,
  tones: config.tones ?? null,
  built: { date: new Date().toISOString().slice(0, 10), commit: commit(dirname(resolve(opts.files[0]))) },
  code,
  maps,
};
const views = maps.flatMap((map) => map.views);
const summary = `${maps.length} maps, ${views.length} views, ${views.flatMap((view) => view.flows).length} flows${code ? `, ${Object.keys(code.files).length} code files` : ''}`;

if (opts.json) write(opts.json, JSON.stringify(bundle));
if (opts.check) {
  console.log(`OK: ${summary}`);
} else {
  const html = await render(bundle);
  write(opts.out, html);
  console.log(`${opts.out}: ${summary}, ${Math.round(html.length / 1024)} KB`);
}
