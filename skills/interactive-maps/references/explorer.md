# Repository Explorer

Run the complete example from the skill root after `npm install --prefix scripts`:

    node scripts/build-map.mjs examples/web-shop.yaml --config examples/explorer.yaml --check
    node scripts/build-map.mjs examples/web-shop.yaml --config examples/explorer.yaml --out shop.html
    uv run --with playwright python scripts/check-map.py shop.html --channel chrome

Use one map and linked views. Start with a small platform topology, not a
directory dump. Keep the product journey beside it: what enters the system,
which component transforms it, where it is stored, and what can fail.
Use real identifiers for functions, apps, tools, schemas and files. Show
queues and data stores even where they have no directory. Group by folder
in the Explorer and by runtime responsibility on the canvas.

## Config contract

`explorer` enables the floating Explorer instead of type filters. Its keys:

- `repository`: name, verified credential-free URL (`url`), `branch` (base),
  `workspace`, `tenant`. Omit unknown facts. Hover or focus the title.
- `paths`: record id to slash-separated folder path. The builder adds all
  embedded sources at their paths. Never include secret file names or case IDs.
- `network`: optional view id for the complete graph. `groups` maps each
  overview record to its component ids in row order for clickable rows.
- `homes`: record id to canonical view id. A table belongs in its schema
  view even when it also occurs in the app diagram. First occurrence otherwise.
- `edges`: additional `[sourceId, targetId, shortVerb]` triples across views.
  In-view lines are indexed automatically. Both directions must be navigable.
  Distinguish calls, indirect reads, writes and triggers; check them in code.
- `codeTours`: guided execution paths, each `{nl, en, steps}`. Each step
  has `{title, view, code, focus, nl, en}`. Reference an already embedded
  `path#symbol`. Use a short, unique prefix of the exact statement as
  `focus` (ignoring indentation). `--check` rejects missing and ambiguous
  matches. Do not store line numbers. Explain the input, decision and
  observable effect at that line, not the mechanics of the viewer.
  Start with a real success path, then show an exception or retry. Never
  present a static source walkthrough as a live execution trace.
  All diagram flows with source references also get an automatic code tour.
  Add `about` and a precise `code` to each step for the best result.
- `tour`: ordered `{title, view, box?, code?, nl, en}` records. Target the tree,
  panel or source by omitting or including box/code. Walk from an event to a
  handler, a decision and a table, ending at an actual source anchor. Do not
  autoplay. Keep each explanation short and explain why the transfer matters.
- `translations`: exact NL to EN UI strings, excluding source, paths and IDs.
  English is the default. With one language, author all map text in English.
  Omit the switch for a single language. Never translate code or filenames.

## Generated workspace maps

The reader opens Markdown in Preview; Source shows the original text. Explicit
line anchors still open at the source selection. HTML is escaped, images use
their alt text and links are inert. No external requests during preview.

For dynamic maps generate the above config from manifests, schema files and
parsed call sites. Fail on missing records, dead links, missing tour anchors
and stale HTML. Pin ELK and Lucide, keep Git dates out of deterministic
payloads with `--stable` and compare decompressed content when builds use different gzip
implementations. Review whole embedded files even for symbol links. Exclude
fixtures, secret values, personal data and production examples in comments.
Never upload a private map to a public preview.

For a custom `buildPage` bundle see `explorer()` in `scripts/build-map.mjs`.
Runtime view IDs include the map prefix. Optional `explorer.groups` maps
overview records to arrays of child IDs matching their row order; `network`
names the full connections view. Use the same HTML for standalone and sandboxed
iframe, with `maps-host` theme messages from `parent`. See code-generation.md.

## Acceptance

Open standalone first, then a separate tab with the built app in a local host.
No extra navigation bar. Keep a theme icon on the canvas in both versions.
Label any simulated SDK. Check the live host separately when authorized.
Exercise Cmd/Ctrl+B, Cmd/Ctrl+K, folder expansion, title tooltip, app -> table
-> source -> Back, language switch mid-step, next/previous/Escape on the tour,
and host theme changes without losing selection. Test light/dark and phone.
Show the two previews, not a deliberately damaged stale-output test fixture.
