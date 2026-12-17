<h1 align="center">
  <a href="https://friett.github.io/agent-skills/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset=".github/header-dark.svg">
      <img src=".github/header-light.svg" alt="Agent skills" width="100%">
    </picture>
  </a>
</h1>

<p align="center">Agent skills for Claude Code, Codex, Cursor, VS Code and compatible agents.</p>

<p align="center">
  <a href="https://friett.github.io/agent-skills/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset=".github/website-dark.svg">
      <img src=".github/website-light.svg" alt="Website" height="40">
    </picture>
  </a>
</p>

| Skill | Description |
|---|---|
| [interactive-maps](skills/interactive-maps/SKILL.md) | System maps as a single HTML file, built from YAML or JSON ([documentation](https://friett.github.io/agent-skills/)) |
| [taste](skills/taste/SKILL.md) | Minimal style for design and wording, shared principles |
| [taste-text](skills/taste-text/SKILL.md) | Wording for documentation, blogs, emails, slides and UI text |
| [taste-design](skills/taste-design/SKILL.md) | Visual pointers for slides, documents, diagrams and interfaces |
| [taste-web](skills/taste-web/SKILL.md) | Layout and motion for minimal, scroll-driven websites |
| [taste-app](skills/taste-app/SKILL.md) | Layout and interaction for functional applications |

## Installation

All agents:

```shell
npx skills@latest add friett/agent-skills
```

Claude Code plugin:

```text
/plugin marketplace add friett/agent-skills
/plugin install fried@friett
```

Codex marketplace:

```shell
codex plugin marketplace add friett/agent-skills
```

VS Code: command `Chat: Install Plugin from Source`, source `https://github.com/friett/agent-skills`

## Structure

| Path | Content |
|---|---|
| `skills/` | Skills |
| `.claude-plugin/` | Claude Code plugin and marketplace manifests |
| `plugin.json` | [Agent Plugins](https://agent-plugins.org) manifest |
| `site/` | Website source |
| `docs/` | Website build, GitHub Pages root |
| `tests/` | Validator tests |
| `.github/` | README images |

## Development

```shell
npm install --prefix skills/interactive-maps/scripts
node --test tests/*.test.mjs
node site/build.mjs
```

## License

[MIT](LICENSE). Fonts: Instrument Serif and Inter (OFL, `site/fonts/`). Map icons:
[Lucide](https://lucide.dev) (ISC). Site icon: [Twemoji](https://github.com/jdecked/twemoji) (CC BY 4.0).
