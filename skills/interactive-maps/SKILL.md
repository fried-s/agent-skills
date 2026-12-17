---
name: interactive-maps
description: Interactive system maps (architecture, data model, process, codebase) as one self-contained HTML file, with linked views, record details and step-by-step flows. Use for an interactive map, an explorable architecture diagram, a clickable system overview, or a walkthrough of a request, change or record through a system. Not for geographic maps or static diagrams.
---

# interactive-maps

Input: YAML or JSON map files. Output: one self-contained HTML file.
`<skill>`: directory of this file.

## Workflow

1. **Source analysis:** code, configuration, docs. Verified facts only. Open points as questions to the user.
2. **View selection:** one overview, one detail view per dense area, a link from each overview box to its detail view.
3. **Map definition:** one file per map. Format: [references/map-format.md](references/map-format.md). Template: [examples/web-shop.yaml](examples/web-shop.yaml).
4. **Setup, once:** `npm install --prefix <skill>/scripts`
5. **Validation:** `node <skill>/scripts/build-map.mjs map.yaml --check`. Full problem list per run. Repeat until `OK`.
6. **Build:** `node <skill>/scripts/build-map.mjs map.yaml --out maps.html`. Multiple map files: one page. Optional: `--config maps.config.yaml`.
7. **Browser test:** `uv run --with playwright python <skill>/scripts/check-map.py maps.html --out shots`. Installed Chrome: `--channel chrome`. Visual review of all screenshots.
8. **Delivery:** `maps.html` plus map files.

## Text rules

Scope: every `name`, `title`, `sub`, `about`, `note` and line label. Enforcement: validator.

- Noun phrases in standard technical terms, no sentences, no final punctuation
- No marketing language, no second person
- Existing names from the code and the team

| Correct | Incorrect |
|---|---|
| Payment confirmation | The provider confirms the payment |
| Stock check | Checks if the item is in stock |
| Public HTTP API | The only service the browser talks to |

## Design rules

- Overview: 15 boxes maximum. Larger sets: detail views, or `grid` for groups without lines.
- Line label: transferred object or protocol, one or two words, such as `orders` or `HTTPS`. Not `uses`.
- Flows: one to three per main view. One transfer or action per step.
- `Kind` field on every record, for filters.
- Monochrome by default. One `accent`, and `tones` only for a distinction with meaning, such as external systems.
- No secrets, tokens or personal data.

## Further topics

- Wording and look outside these rules: `taste`, if installed
- Generated records, consistency test, viewer embedding: [references/code-generation.md](references/code-generation.md)
- Title, accent colour, code links, filters, tones: config section of [references/map-format.md](references/map-format.md)
