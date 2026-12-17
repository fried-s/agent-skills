// Builds docs/ (GitHub Pages): overview, one page per skill, llms.txt, maps.
//   npm install --prefix skills/interactive-maps/scripts && npm install --prefix site && node site/build.mjs
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { basename, resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Marked } from 'marked';
import { siGithub } from 'simple-icons';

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
const maps = ['site/maps/skill.yaml', 'site/maps/web-page.yaml', 'skills/interactive-maps/examples/web-shop.yaml', 'skills/interactive-maps/examples/organisation.yaml']
  .map((file) => normalise(parse(read(file)), basename(file, '.yaml')));
checkLinks(maps);
const { embedCode } = await import(pathToFileURL(resolve(SKILL, 'scripts/code.mjs')));
const shop = parse(read('skills/interactive-maps/examples/maps.config.yaml'));
const code = embedCode(maps, resolve(SKILL, 'examples', shop.code_root));
const bundle = { title: config.title, accent: config.accent, codeUrl: shop.code_url, code, filters: config.filters, tones: null, built: null, maps };
const marks = iconMarkup(icons, iconNames(bundle));
const viewer = read('skills/interactive-maps/assets/viewer.html');

const start = { embedded: true, hash: 'v=skill/overview', theme: 'light', play: true };
const layouts = await layoutAll(new ELK(), bundle);
const openSidebar = 'if (innerWidth > 1100) document.body.classList.add("side-open");';
const page = (options) => buildPage(options ? viewer.replace(openSidebar, '') : viewer, { bundle, layouts, icons: marks }, options);
const [embed, full] = [await page(start), await page(null)];

const SITE = 'https://friett.github.io/agent-skills/';
const REPO = 'https://github.com/friett/agent-skills';
const skills = parse(read('site/skills.yaml')).map((skill) => ({ files: ['SKILL.md'], ...skill }));
const listed = skills.map((skill) => skill.name).sort().join();
const present = readdirSync(resolve(ROOT, 'skills')).sort().join();
if (listed !== present) throw new Error(`site/skills.yaml lists ${listed}, skills/ has ${present}`);

const esc = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const brand = (icon) => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${icon.path}"/></svg>`;
const line = (body) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
const agentIcon = (name) => readFileSync(resolve(HERE, `node_modules/@lobehub/icons-static-svg/icons/${name}.svg`), 'utf8')
  .replace(/<title>.*?<\/title>/, '').replace(/<path d="M19.503 0H4.496[^>]*fill="#fff"><\/path>/, '').replace(/ (height|width|style)="[^"]*"/g, (all, _, at, svg) => (at < svg.indexOf('>') ? '' : all)).trim();
// Icon only on the page, name for screen readers
const AGENTS = [
  ['Claude Code', 'claudecode-color'], ['Codex', 'codex-color'], ['Cursor', 'cursor'],
  ['GitHub Copilot', 'githubcopilot'], ['Gemini CLI', 'geminicli-color'], ['OpenCode', 'opencode'],
].map(([name, file]) => ({ name, svg: agentIcon(file) }));
const agentSvg = (name) => AGENTS.find((entry) => entry.name === name).svg;
const ICON = {
  github: brand(siGithub), claude: agentIcon('claude-color'),
  copy: line('<rect width="13" height="13" x="8" y="8" rx="2.5"/><path d="M4.500 16A2 2 0 0 1 3 14V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 1.500"/>'),
  text: line('<path d="M14 2.500H6.500a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V8z"/><path d="M14 2.500V8h5.500M8.500 13h7M8.500 17h5"/>'),
  zip: line('<path d="M12 3v12M7 10.500l5 5 5-5M4 20.500h16"/>'),
};

const slug = (text) => text.toLowerCase().replace(/<[^>]+>/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const tab = (file) => slug(basename(file).replace(/\.md$/, ''));
const body = (text) => text.replace(/^---\n[\s\S]*?\n---\n/, '').replace(/^\s*# .*\n/, '').trim();

function markdown(text, skill, file) {
  const toc = [];
  const marked = new Marked({
    renderer: {
      heading({ tokens, depth }) {
        const html = this.parser.parseInline(tokens);
        const id = `${tab(file)}-${slug(html)}`;
        if (depth === 2) toc.push([id, html]);
        return `<h${depth} id="${id}">${html}</h${depth}>\n`;
      },
      link({ href, tokens }) {
        const label = this.parser.parseInline(tokens);
        if (/^[a-z]+:|^#/.test(href)) return `<a href="${esc(href)}">${label}</a>`;
        const path = new URL(href, `file:///${file}`).pathname.slice(1);
        return `<a href="${skill.files.includes(path) ? `#${tab(path)}` : `${REPO}/blob/main/skills/${skill.name}/${path}`}">${label}</a>`;
      },
      codespan({ text: code }) {
        const other = skills.some(({ name }) => name === code && name !== skill.name);
        return other ? `<a href="../${code}/"><code>${code}</code></a>` : `<code>${esc(code)}</code>`;
      },
      html({ text: raw }) { return esc(raw); },
    },
  });
  const html = marked.parse(text).replace(/<table>/g, '<div class="scroll"><table>').replace(/<\/table>/g, '</table></div>');
  return { html, toc };
}

const agent = (heading, prompt, text, extra = '') => `<div class="card agent lit">
          <h2>${heading}</h2>
          <blockquote id="prompt">${esc(prompt)}</blockquote>
          <div class="row">
            <button type="button" class="btn full" data-copy="#prompt">${ICON.copy}<span>Copy</span></button>
            <a class="icon lit brand" href="https://claude.ai/new?q=${encodeURIComponent(prompt)}" target="_blank" rel="noopener" aria-label="Open in Claude">${ICON.claude}</a>
            <a class="icon" href="${text}" aria-label="Text version for language models" title="Text version for language models">${ICON.text}</a>${extra}
          </div>
        </div>`;

const install = (skill) => {
  const only = skill ? ` --skill ${skill}` : '';
  const chip = (label, type, command, on, name) => `<button type="button" class="chip${name ? ' brand' : ''}"${name ? ` aria-label="${name}"` : ''} data-type="${type}" data-cmd="${command}" aria-pressed="${on}">${label}</button>`;
  const first = `npx skills@latest add friett/agent-skills${only}`;
  return `<div class="card code lit box">
        <div class="chips" role="group" aria-label="Agent">
          ${chip('All agents', 'Shell', first, true)}
          ${chip(agentSvg('Claude Code'), 'Agent prompt, all skills', '/plugin marketplace add friett/agent-skills&#10;/plugin install fried@friett', false, 'Claude Code')}
          ${chip(agentSvg('Codex'), 'Shell, all skills', 'codex plugin marketplace add friett/agent-skills', false, 'Codex')}
          ${chip(agentSvg('GitHub Copilot'), 'Command palette: Chat: Install Plugin from Source', REPO, false, 'GitHub Copilot')}
        </div>
        <p class="type" id="type">Shell</p>
        <pre id="cmd">${first}</pre>
        <div class="row"><button type="button" class="btn full" data-copy="#cmd"><span>Copy</span></button>${skill ? `<a class="btn lit" href="../${skill}.zip" download>Zip archive</a>` : ''}</div>
      </div>`;
};

const layout = read('site/layout.html');
// New address per change: no old style with a new page
const version = createHash('sha256').update(read('site/style.css') + read('site/site.js') + embed).digest('hex').slice(0, 8);
const render = (values) => layout.replace(/\{\{(\w+)\}\}/g, (_, key) => {
  const value = { site: SITE, repo: REPO, github: ICON.github, version, ...values }[key];
  if (value === undefined) throw new Error(`layout.html: no value for ${key}`);
  return value;
});

const out = resolve(ROOT, 'docs');
const write = (path, content) => { mkdirSync(dirname(resolve(out, path)), { recursive: true }); writeFileSync(resolve(out, path), content); };
const preview = readFileSync(resolve(out, 'preview.png'));
rmSync(out, { recursive: true, force: true });
write('preview.png', preview);
write('.nojekyll', '');
write('maps.html', full);
write('embed.html', embed);
for (const file of ['icon.svg', 'style.css', 'site.js', 'fonts/instrument-serif.woff2', 'fonts/inter.woff2']) write(file, readFileSync(resolve(HERE, file)));

const about = 'Open-source agent skills for interactive maps, wording and design';
const row = (skill) => `      <li>
        <a class="item" href="${skill.name}/">
          <div><h2>${skill.name}</h2><p>${esc(skill.about)}</p><p class="for">${skill.use.join(', ')}</p></div>
          <div class="art">${read(`site/art/${skill.name}.svg`).trim()}</div>
        </a>
        <a class="icon" href="${REPO}/tree/main/skills/${skill.name}" aria-label="${skill.name} on GitHub" title="${skill.name} on GitHub">${ICON.github}</a>${skill.parts ? `
        <ul class="parts">${skill.parts.map((part) => `<li><a href="${skill.name}/#${part.id}"><div class="art">${read(`site/art/${part.id}.svg`).trim()}</div><h3>${part.name}</h3><p>${esc(part.about)}</p></a></li>`).join('')}</ul>` : ''}
      </li>`;
write('index.html', render({
  title: 'Agent skills', description: about, url: SITE, base: '', markdown: 'llms-full.txt', class: 'home',
  main: `
  <main>
    <div class="hero">
      <div>
        <h1>Agent skills</h1>
        <p class="role">Interactive maps, wording and design</p>
        <ul class="agents" aria-label="Agents">${AGENTS.map(({ name, svg }) => `<li role="img" aria-label="${name}">${svg}</li>`).join('')}</ul>
      </div>
      <div>
        ${agent('Prompt for your agent', `Read ${SITE}llms.txt and list the skills, one line each. Then ask which task I have, and follow or install the skills that fit.`, 'llms.txt')}
      </div>
    </div>

    <ul class="index">
${skills.map(row).join('\n')}
    </ul>

    <section id="install" class="get">
      <div class="side">
        <h2>Installation</h2>
        <dl>
          <div><dt>Content</dt><dd>${skills.length} skills</dd></div>
          <div><dt>Single skill</dt><dd><code>--skill taste</code></dd></div>
          <div><dt>License</dt><dd>MIT</dd></div>
        </dl>
      </div>
      ${install()}
    </section>
  </main>
`,
}));

// Former pages of the merged skills
for (const [from, to] of [['taste-text', '#text'], ['taste-web', '#web'], ['taste-app', '#app'], ['taste-design', '#skill-look']]) {
  write(`${from}/index.html`, `<!doctype html><meta charset="utf-8"><title>taste</title><link rel="canonical" href="${SITE}taste/"><meta http-equiv="refresh" content="0; url=../taste/${to}"><a href="../taste/${to}">taste</a>\n`);
}

const full_text = [];
for (const [index, skill] of skills.entries()) {
  const { name, files } = skill;
  const source = (file) => read(`skills/${name}/${file}`);
  if (!source('SKILL.md').startsWith(`---\nname: ${name}\n`)) throw new Error(`${name}/SKILL.md: other name in the frontmatter`);
  const panels = files.map((file) => {
    const raw = source(file);
    const common = `class="file${file.endsWith('.md') ? '' : ' plain'}" id="${tab(file)}" data-raw="${file}" data-source="${REPO}/blob/main/skills/${name}/${file}"`;
    if (!file.endsWith('.md')) return `<div ${common}><div class="md"><pre tabindex="0"><code>${esc(raw.trim())}</code></pre></div></div>`;
    const { html, toc } = markdown(body(raw), skill, file);
    return `<div ${common}><nav class="toc" aria-label="Sections of ${basename(file)}">${toc.map(([id, text]) => `<a href="#${id}">${text}</a>`).join('')}</nav><article class="md">${html}</article></div>`;
  });
  const after = skills[(index + 1) % skills.length];
  const zip = `<a class="icon" href="../${name}.zip" download aria-label="Zip archive" title="Zip archive">${ICON.zip}</a>`;
  write(`${name}/index.html`, render({
    title: name, description: esc(`Agent skill. ${skill.about}.`), url: `${SITE}${name}/`, base: '../', markdown: 'SKILL.md', class: 'page',
    main: `
  <a class="back" href="../">Agent skills</a>
  <main>
    <div class="hero">
      <div>
        <h1 class="id">${name}</h1>
        <p class="lead">${esc(skill.about)}</p>
      </div>
    </div>

    <div class="facts">
      <dl>
        <div><dt>Use</dt><dd>${skill.use.join(', ')}</dd></div>
        <div><dt>Not for</dt><dd>${skill.not}</dd></div>
        ${skill.needs ? `<div><dt>Required</dt><dd>${skill.needs}</dd></div>\n        ` : ''}<div><dt>Files</dt><dd><a href="${REPO}/tree/main/skills/${name}">skills/${name}</a></dd></div>
      </dl>
      ${agent('Prompt for your agent', `Read ${SITE}${name}/SKILL.md and follow this skill. Then ask which task I have.`, 'SKILL.md', zip)}
    </div>
${name === 'interactive-maps' ? `\n    <div class="doc">\n${read('site/showcase.html')}    </div>\n` : ''}
    <div class="doc" id="files">
      <div class="card lit">
        <div class="bar">
          <nav class="tabs" aria-label="Files">${files.map((file) => `<a href="#${tab(file)}">${basename(file)}</a>`).join('')}</nav>
          <button type="button" class="icon" id="copy-file" aria-label="Copy file" title="Copy file">${ICON.copy}<span class="sr" role="status">Copy file</span></button>
          <a class="icon" id="raw" href="SKILL.md" aria-label="Plain text" title="Plain text">${ICON.text}</a>
          <a class="icon" id="source" href="${REPO}/blob/main/skills/${name}/SKILL.md" aria-label="File on GitHub" title="File on GitHub">${ICON.github}</a>
        </div>
        ${panels.join('\n        ')}
      </div>
    </div>
${name === 'interactive-maps' ? `\n${read('site/prompts.html')}` : ''}
    <section id="install" class="get">
      <div class="side"><h2>Installation</h2></div>
      ${install(name)}
    </section>
  </main>
  <a class="next" href="../${after.name}/"><span>Next skill</span><span>${after.name}</span></a>
`,
  }));
  for (const file of files) write(`${name}/${file}`, source(file));
  execFileSync('zip', ['-qrX', resolve(out, `${name}.zip`), name, '-x', '*/node_modules/*', '*/package-lock.json'], { cwd: resolve(ROOT, 'skills') });
  for (const file of files) full_text.push(`<file path="skills/${name}/${file}" url="${SITE}${name}/${file}">\n${source(file).trim()}\n</file>`);
}

// llmstxt.org: H1, summary, details, then lists of links
const intro = `# Agent skills

> ${about}.

A skill is a folder with a \`SKILL.md\` file: instructions for one type of task. Two ways of use:

- Direct: read the \`SKILL.md\` below that fits the task and follow it
- Installed: \`npx skills@latest add friett/agent-skills\`, or one skill with \`--skill <name>\`. Plugin: \`/plugin marketplace add friett/agent-skills\`, then \`/plugin install fried@friett\`

\`interactive-maps\` also needs its scripts: installation, or the [zip archive](${SITE}interactive-maps.zip). \`taste\` is text only: read the references that fit the task.
`;
const link = (skill) => `- [${skill.name}](${SITE}${skill.name}/SKILL.md): ${skill.about}. Use: ${skill.use.join(', ')}. Not for: ${skill.not}.`;
const extra = skills.flatMap((skill) => skill.files.slice(1).map((file) => `- [${skill.name}: ${basename(file)}](${SITE}${skill.name}/${file})`));
write('llms.txt', `${intro}
## Skills

${skills.map(link).join('\n')}

## References

${extra.join('\n')}

## Optional

- [All files in one document](${SITE}llms-full.txt)
- [Source code](${REPO}): repository, MIT license
- [Website](${SITE}): overview for people
`);
write('llms-full.txt', `${intro}\n${full_text.join('\n\n')}\n`);
console.log(`docs/: overview, ${skills.length} skill pages, llms.txt, llms-full.txt, maps.html ${Math.round(full.length / 1024)} KB`);

// README images: brand icons, light and dark
const place = (svg, x, size) => svg.replace('<svg ', `<svg x="${x}" width="${size}" height="${size}" `);
const image = (path, icons) => {
  const size = 28, gap = 22, width = icons.length * (size + gap) - gap;
  for (const [mode, ink] of [['light', '#000'], ['dark', '#fff']]) {
    writeFileSync(resolve(ROOT, `.github/${path}-${mode}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${size}" viewBox="0 0 ${width} ${size}" color="${ink}">${icons.map((svg, i) => place(svg, i * (size + gap), size)).join('')}</svg>\n`);
  }
};
image('agents', AGENTS.map(({ svg }) => svg));
for (const [path, name] of [['plugin-a', 'Claude Code'], ['plugin-b', 'Codex'], ['plugin-c', 'GitHub Copilot']]) image(path, [agentSvg(name)]);
