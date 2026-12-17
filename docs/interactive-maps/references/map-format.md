# Map format

One map per file, YAML or JSON. Unknown keys: validation error.

## Map

| Key | Required | Description |
|---|---|---|
| `title` | yes | Map title |
| `records` | yes | Records by id |
| `views` | yes | Views, first one as default |
| `id` | no | Map id, default: file name without extension |
| `icon` | no | [Lucide](https://lucide.dev/icons) icon name, default: `map` |
| `about` | no | Map scope |

## Record

Single definition, reuse across views.

| Key | Required | Description |
|---|---|---|
| `name` | yes | Box title |
| `sub` | no | Box subtitle |
| `icon` | no | Lucide icon name |
| `about` | no | Description in the detail panel |
| `badge` | no | Box tag, such as `retired` |
| `fields` | no | Key-value pairs for detail panel and filters |
| `rows` | no | Table: `{title, items: [{name, type, note}]}` |

Reserved fields:

| Field | Description |
|---|---|
| `Kind` | Record type, for filters and optional icon colour |
| `Code`, `Docs` | Comma-separated paths, links with `code_url` in the config |

Quotes required for values with a comma inside `{...}`.

## View

| Key | Required | Description |
|---|---|---|
| `id` | yes | View id, unique per map |
| `title` | yes | View title |
| `nodes` | yes | Record ids and groups |
| `about` | no | View scope |
| `lines` | no | `'from -> to'` or `'from -> to: label'` |
| `links` | no | Detail views: `box: view` or `box: map/view` |
| `flows` | no | Flows |
| `grid` | no | Aspect ratio of a row layout, such as `1.6`, for views without lines |

- Id characters: letters, digits, `_`, `.`, `:`, `-`
- One occurrence per box and view
- One line per direction between two boxes
- Quotes required for lines with a label

Group: a record id with nested nodes, optional `grid`.

```yaml
nodes:
- shopper
- id: backend
  nodes: [api, worker]
- id: tables
  grid: 1.6
  nodes: [orders, customers, products]
```

## Flow

| Key | Required | Description |
|---|---|---|
| `id` | yes | Flow id, unique per view |
| `title` | yes | Flow title |
| `steps` | yes | Ordered steps |
| `about` | no | Flow scope |

Step: `title`, optional `about`, and exactly one of:

- `go: a -> b`: transfer along an existing line, either direction
- `at: box`: action in one box

```yaml
flows:
- id: checkout
  title: Paid order
  steps:
  - {go: shopper -> api, title: Order submission}
  - {at: api, title: Stock check}
```

## Text limits

| Text | Maximum words |
|---|---|
| `name`, `sub` | 6 |
| `title` | 8 |
| `about` | 20 |
| `note` | 10 |
| Line label | 3 |

Sentences and final punctuation: validation error.

## Config

Optional YAML file, argument `--config`.

| Key | Description |
|---|---|
| `title` | Page title |
| `accent` | Accent colour for flows and active items, default: black or white by theme |
| `code_url` | URL template for `Code` and `Docs`, placeholder `{path}` |
| `filters` | Filter fields, default: fields with 2 to 8 distinct short values |
| `tones` | Icon colour per `Kind`: `external` (blue), `infra` (teal), `data` (green), `app` (accent). Default: monochrome |

Example: [maps.config.yaml](../examples/maps.config.yaml)

## URL state

`maps.html#v=<map>/<view>&f=<flow>&s=<step>`

## Keyboard shortcuts

| Key | Action |
|---|---|
| ⌘K, Ctrl+K | Search in views, flows and boxes |
| Space | Flow playback |
| Left, Right | Previous step, next step |
| Esc | Flow stop, panel close |
| F | Full view |
| +, - | Zoom |
