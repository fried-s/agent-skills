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
| `Code`, `Docs` | Comma-separated [code references](#code-reference) |

Row keys: `name`, optional `type`, `note` and `code`.
Quotes required for values with a comma or `#` inside `{...}`.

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
| `direction` | no | `right` (default) or `down`. Phone: direction with the largest scale |
| `rows` | no | Number of `rows` items on each box, default: detail panel only |
| `grid` | no | Aspect ratio of a row layout, such as `1.6`, for views without lines |

- Id characters: letters, digits, `_`, `.`, `:`, `-`
- Layout order: order of `nodes`, first box as the start of a loop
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

Step: `title`, optional `about` and `code`, and exactly one of:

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

## Code reference

Requirement: `code_root` in the config. Without `code_root`: links with `code_url`.

| Form | Section |
|---|---|
| `services/api/orders.py` | File |
| `services/api/orders.py#create_order` | Definition of a function, class, type or table |
| `services/api/orders.py#L12-L28` | Line range |
| `services/api` | All text files in the folder, 40 maximum |

Validation errors: missing path, missing definition, range outside the file, path outside `code_root`, file over 400 KB, key file or detected secret. Secret detection: common formats only.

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
| `code_root` | Project folder for the code reader, relative to the config file |
| `code_url` | Repository link, URL template for `Code` and `Docs`, placeholder `{path}` |
| `filters` | Filter fields, default: fields with 2 to 8 distinct short values |
| `tones` | Icon colour per `Kind`: `external` (blue), `infra` (teal), `data` (green), `app` (accent). Default: monochrome |

Example: [maps.config.yaml](../examples/maps.config.yaml)

## URL state

`maps.html#v=<map>/<view>&f=<flow>&s=<step>`
`maps.html#v=<map>/<view>&b=<box>&c=<code reference>`

## Navigation

| Action | Result |
|---|---|
| Click on a box | Detail panel, emphasis on its lines |
| Double click, or zoom into a linked box | Detail view |
| Zoom out past the full view | Parent view |
| Code icon | Code reader |
| Zoom below 62% | Names only |

## Keyboard shortcuts

| Key | Action |
|---|---|
| ⌘K, Ctrl+K | Search in views, flows, boxes, rows and files |
| Space | Flow playback |
| Left, Right | Previous step, next step |
| Esc | Close of code reader, flow or panel |
| Backspace | Parent view |
| F | Full view |
| +, - | Zoom |
