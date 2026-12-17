---
name: taste-app
description: Layout and interaction for functional applications, such as business apps, internal tools, admin panels and dashboards. Calm screens, command palette, keyboard shortcuts, inline editing, black and white with one brand colour. Use for the design or redesign of an application with daily use. Intended result only, no technical instructions. Not for portfolios, landing pages or marketing sites.
---

# taste-app

Application part of `taste`. Intended result: a quiet tool for daily use. Fast for experts, clear at first use.

## Principles

1. **Task first.** One task per screen, main action always in the same place.
2. **Speed.** Every action within a few keystrokes, immediate response.
3. **Calm.** White space between groups, details on request.
4. **Predictability.** Same pattern for the same action on every screen.

## Interaction

- **Command palette** (`⌘K`, `Ctrl+K`): navigation, search and actions in one place. Recent items first
- **Shortcuts:** one key for frequent actions, visible in menus and tooltips, full list under `?`
- **Inline editing:** click on a value, change, automatic save. No separate edit page
- **Creation in context:** new item in the list itself
- **Undo over confirmation.** Confirmation only for permanent or external actions
- **Details:** side panel next to the list, context preserved
- **Feedback:** short message near the action, no blocking popups

## Look

| Element | Result |
|---|---|
| Colour | Black, white, grey. One brand colour for the main action and the active item |
| Status | Short word plus icon, readable without colour |
| Titles | Small, tight sans serif. No display type |
| Navigation | Narrow sidebar with icons and names, collapsible |
| Lists | One line per item, aligned columns, key fields only, filters above |
| Explanation | Tooltip behind an info icon, no help paragraphs |
| Motion | Almost none. Short transitions for cause and effect, no scroll effects |

## States

- **Empty:** name of the missing item and one action
- **Loading:** outline of the content, no jumps
- **Error:** cause, solution, input preserved

## Phone

- Bottom bar with the main sections
- Search button in place of `⌘K`, visible actions in place of hover
- List and detail as separate screens, same data and actions

## Final check

- Main task possible without mouse
- Main task possible on a phone
- No dead ends, no unexplained icon
- Nothing on the screen without use for the task
