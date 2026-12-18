---
name: interactive-maps
description: Interactive map of any system or structure as one self-contained HTML file, with linked views, zoom into details, record details, step-by-step flows and readable source code. Subjects with code, such as architecture, data model, API or codebase, and subjects without code, such as a use case, business process, organisation chart, infrastructure, customer journey or supply chain. Use for an interactive map, clickable overview, explorable diagram, org chart, process map or walkthrough. Not for geographic maps or static diagrams.
---

# interactive-maps

Input: YAML or JSON map files. Output: one self-contained HTML file.
`<skill>`: directory of this file.

English by default. Keep original code, identifiers and filenames intact.
Markdown opens as a rendered preview, with a Source toggle for exact text.

## Sources

| Source | Facts from | Records | Example |
|---|---|---|---|
| Code | Repository, configuration, docs | `Code` field per record, code in the reader | [web-shop.yaml](examples/web-shop.yaml) |
| No code | Conversation, documents, spreadsheets, cloud console, interviews | `Source` field for the origin of a fact | [organisation.yaml](examples/organisation.yaml) |

- Mixed maps: both sources, such as a use case with links to the services behind it
- Sync with the code in CI: [references/code-generation.md](references/code-generation.md)
- Repository or Wonderful workspace: read [references/explorer.md](references/explorer.md) first. Use the Explorer profile for folders, graph navigation, spotlight tours, bilingual copy and a source reader. Keep the classic profile for subjects without a repository.
- Product tours for code: lead with the execution path, not a tour of the buttons. Trace the data through real calls and branch conditions. Include a stop or retry path. Link every stop to a checked source statement.
- No repository search for a subject without code

## Workflow

1. **Subject and source:** purpose, reader, code or no code.
2. **Facts:** verified facts only. Open points as questions to the user, no invented names, numbers or steps.
3. **View selection:** one overview, one detail view per dense area, a link from each overview box to its detail view.
4. **Map definition:** one file per map. Format: [references/map-format.md](references/map-format.md). Template: the example of the source.
5. **Setup, once:** `npm install --prefix <skill>/scripts`
6. **Validation:** `node <skill>/scripts/build-map.mjs map.yaml --check`. Full problem list per run. Repeat until `OK`.
7. **Build:** `node <skill>/scripts/build-map.mjs map.yaml --out maps.html`. Multiple map files: one page. Optional: `--config maps.config.yaml`.
8. **Browser test:** `uv run --with playwright python <skill>/scripts/check-map.py maps.html --out shots`. Installed Chrome: `--channel chrome`. Visual review of all screenshots.
9. **Delivery:** `maps.html` plus map files.

## View types

| Subject | View |
|---|---|
| Architecture, infrastructure | Groups for hosts, networks or accounts, protocol as line label |
| Use case, business process | Actors and documents as boxes, first actor first, one flow per scenario |
| Organisation chart, hierarchy | `direction: down`, lines without labels |
| Data model | `rows: 6` for columns on the boxes, foreign key as line label |
| API, codebase | Functions or endpoints as `rows` with `code` |
| Inventory | `grid`, no lines |

## Code reader

- Config key `code_root`: project folder. Content of all referenced files inside `maps.html`.
- References: `path`, `path#symbol`, `path#L10-L20`. `path#symbol` preferred, line numbers stay correct after code changes.
- Positions: `Code` and `Docs` field, `code` of a row, `code` of a flow step.
- Flow through code: `code` on every step with a function behind it.
- Output with source code: same access as the repository. Publication of private code only after approval by the user.

## Text rules

Scope: every `name`, `title`, `sub`, `about`, `note` and line label. Enforcement: validator.

- Noun phrases in standard technical terms, no sentences, no final punctuation
- No marketing language, no second person
- Existing names from the code, the documents and the team

| Correct | Incorrect |
|---|---|
| Payment confirmation | The provider confirms the payment |
| Stock check | Checks if the item is in stock |
| Public HTTP API | The only service the browser talks to |

## Design rules

- Overview: 15 boxes maximum. Larger sets: detail views, or `grid` for groups without lines.
- Line label: transferred object or protocol, one or two words, such as `orders` or `HTTPS`. Not `uses`.
- Flows: one to three per main view. One transfer or action per step.
- Box text: `name` for the subject, `sub` for its role. No repetition of `Kind`.
- `Kind` field on every record, for filters.
- Monochrome by default. One `accent`, and `tones` only for a distinction with meaning, such as external systems.
- No secrets, tokens or personal data.

## Further topics

- Wording and look outside these rules: `taste`, if installed
- Generated records, consistency test, viewer embedding: [references/code-generation.md](references/code-generation.md)
- Title, accent colour, code links, filters, tones: config section of [references/map-format.md](references/map-format.md)
