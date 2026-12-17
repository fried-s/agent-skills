# Code-generated maps

Purpose: maps in sync with the code. Generated records, handwritten views and flows.

## Pattern

1. Generator in the language of the project. Sources: manifests, routers, data models, workflow files.
2. Id prefix per source, such as `api.`, `t.` or `wf.`
3. Handwritten YAML as an overlay on the generated records
4. JSON output in the map format, input for `build-map.mjs`
5. One command for generation and build, such as `make maps`

## Consistency test

Failure conditions:

- Code element without record
- Record without code element
- Invalid code reference: `build-map.mjs --check` with `code_root`
- Outdated `maps.html`

CI without a browser: `build-map.mjs --check`

## Viewer embedding

`buildPage(template, data, start)` in `scripts/core/page.mjs`, with a sandboxed frame. `play`: automatic flow playback.

```js
{ embedded: true, hash: 'v=map/view&f=flow&s=1', theme: 'light', play: false }
```

Validated maps for a custom layout step: `--json maps.json`. Environment of `layout.mjs` and `page.mjs`: Node or browser.

| Direction | `source` | `type` | Data |
|---|---|---|---|
| Frame to host | `maps-viewer` | `map-route` | `hash`, `push` for a new history entry |
| Frame to host | `maps-viewer` | `map-download` | None |
| Host to frame | `maps-host` | `map-theme` | `theme`: `light` or `dark` |
| Host to frame | `maps-host` | `map-go` | `hash` |

Sender verification in the host required.
