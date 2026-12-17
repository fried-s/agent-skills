// Source code for the code reader: reference resolution and file contents.

import { readFileSync, readdirSync, realpathSync, statSync } from 'node:fs';
import { basename, join, relative, sep } from 'node:path';
import { MapError, paths } from './core/spec.mjs';

const MAX_FILE = 400_000;
const MAX_FOLDER = 40;
const SKIPPED = /^(\.|node_modules$|__pycache__$|dist$|build$|vendor$)/;
const SECRET_FILE = /^\.env|\.(pem|key|p12|pfx|keystore)$|^id_(rsa|ed25519|ecdsa)$/i;
const SECRET_TEXT = /-----BEGIN [A-Z ]*PRIVATE KEY-----|\bAKIA[0-9A-Z]{16}\b|\bgh[pousr]_\w{30,}|\bgithub_pat_\w{30,}|\bsk-[\w-]{30,}|\bxox[abprs]-[\w-]{20,}/;
const KEYWORDS = 'async|def|class|function|const|let|var|func|fn|type|interface|struct|enum|trait|impl|module|table|view|resource|data|record|object';

const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const indent = (line) => line.search(/\S/);

/** Line range of a definition: declaration, decorators above, indented body, closing line. */
export function findSymbol(text, symbol) {
  const lines = text.split('\n');
  const name = escape(symbol);
  const patterns = [
    new RegExp(`\\b(${KEYWORDS})\\b[^=(]*(?<![\\w$])["'\`]?${name}(?![\\w$])`, 'i'),
    new RegExp(`^\\s*[\\w\\s<>\\[\\],.*&:]*(?<![\\w$])["'\`]?${name}["'\`]?\\s*[:=({]`),
  ];
  const start = patterns.map((pattern) => lines.findIndex((line) => pattern.test(line))).find((i) => i >= 0);
  if (start === undefined) return null;
  const base = indent(lines[start]);
  let end = start;
  for (let i = start + 1; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim()) continue;
    if (indent(line) > base) { end = i; continue; }
    if (indent(line) < base || !/^\s*([)\]}]|end\b)/.test(line)) break;
    end = i;
    if (!/[({[:]\s*$/.test(line)) break;
  }
  let from = start;
  while (from > 0 && /^\s*(@|#\[)/.test(lines[from - 1])) from--;
  return { from: from + 1, to: end + 1 };
}

function folder(root, path) {
  const walk = (dir) => readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name)).flatMap((entry) => {
    if (SKIPPED.test(entry.name) || SECRET_FILE.test(entry.name) || entry.isSymbolicLink()) return [];
    const file = join(dir, entry.name);
    if (entry.isDirectory()) return walk(file);
    return entry.isFile() && statSync(file).size <= MAX_FILE && !readFileSync(file).includes(0) ? [file] : [];
  });
  return walk(path).map((file) => relative(root, file).split(sep).join('/'));
}

/** `{ files: {path: text}, refs: {reference: [{path, from, to}]} }` for all code references of the maps. */
export function embedCode(maps, rootPath) {
  const errors = [];
  const files = {};
  const refs = {};
  let root;
  try { root = realpathSync(rootPath); } catch { throw new MapError(`code_root does not exist: ${rootPath}`); }

  const add = (path) => {
    if (Object.hasOwn(files, path)) return;
    const content = readFileSync(join(root, path));
    if (SECRET_FILE.test(basename(path))) throw new Error('secret file');
    if (content.length > MAX_FILE) throw new Error(`file over ${MAX_FILE / 1000} KB`);
    if (content.includes(0)) throw new Error('binary file');
    const text = content.toString('utf8').replace(/\r\n/g, '\n').replace(/\n$/, '');
    if (SECRET_TEXT.test(text)) throw new Error('secret in file');
    files[path] = text;
  };
  const resolveRef = (ref) => {
    const [path, anchor] = ref.replace(/\/$/, '').split('#');
    let real;
    try { real = realpathSync(join(root, path)); } catch { throw new Error('path not in code_root'); }
    if (real !== root && !real.startsWith(root + sep)) throw new Error('path outside code_root');
    if (statSync(real).isDirectory()) {
      const found = folder(root, real);
      if (!found.length) throw new Error('no text files in folder');
      if (found.length > MAX_FOLDER) throw new Error(`${found.length} files in folder, maximum ${MAX_FOLDER}`);
      found.forEach(add);
      return found.map((file) => ({ path: file }));
    }
    add(path);
    if (!anchor) return [{ path }];
    const range = /^L(\d+)(?:-L?(\d+))?$/.exec(anchor);
    if (!range) {
      const symbol = findSymbol(files[path], anchor);
      if (!symbol) throw new Error(`no definition of "${anchor}"`);
      return [{ path, ...symbol, symbol: anchor }];
    }
    const [from, to] = [+range[1], +(range[2] ?? range[1])];
    if (from < 1 || to < from || to > files[path].split('\n').length) throw new Error('line range outside file');
    return [{ path, from, to }];
  };
  const collect = (where, value) => {
    for (const ref of paths(value)) {
      if (/^https?:/.test(ref) || Object.hasOwn(refs, ref)) continue;
      try { refs[ref] = resolveRef(ref); } catch (error) { errors.push(`${where}: code "${ref}": ${error.message}`); }
    }
  };

  for (const map of maps) {
    for (const [id, record] of Object.entries(map.records)) {
      const where = `${map.id}/records/${id}`;
      collect(where, record.fields?.Code);
      collect(where, record.fields?.Docs);
      for (const row of record.rows?.items ?? []) collect(where, row.code);
    }
    for (const view of map.views) for (const flow of view.flows) flow.steps.forEach((step, i) => collect(`${view.id}/${flow.id}/${i + 1}`, step.code));
  }
  if (errors.length) throw new MapError(errors.join('\n'));
  return { files, refs };
}
