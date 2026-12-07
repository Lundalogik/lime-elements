
<!-- Auto Generated Below -->


## Overview

Meta content for menu list items

This sub-component is intended to be passed as `primaryComponent`
to `limel-list-item`, when it is used in the menu list.
It includes command text, badge, and chevron, which are the
features of menu list items.

## Properties

| Property      | Attribute      | Description                                                                             | Type                        | Default     |
| ------------- | -------------- | --------------------------------------------------------------------------------------- | --------------------------- | ----------- |
| `badge`       | `badge`        | Optional badge. Use a `Badge` to also say what the badge counts, and to give it colors. | `Badge \| number \| string` | `undefined` |
| `commandText` | `command-text` | Use to display optional keyboard shortcut or command hint, e.g. `⌘ + K`                 | `string`                    | `undefined` |
| `disabled`    | `disabled`     | Will be set to `true` when the menu item is disabled.                                   | `boolean`                   | `false`     |
| `hotkey`      | `hotkey`       | Hotkey to display. When provided, `commandText` is ignored.                             | `string`                    | `undefined` |
| `showChevron` | `show-chevron` | Shows a submenu chevron to indicate nested items                                        | `boolean`                   | `false`     |


## Dependencies

### Depends on

- [limel-hotkey](../../hotkey)
- [limel-badge](../../badge)

### Graph
```mermaid
graph TD;
  limel-menu-item-meta --> limel-hotkey
  limel-menu-item-meta --> limel-badge
  limel-badge --> limel-tooltip
  limel-tooltip --> limel-portal
  limel-tooltip --> limel-tooltip-content
  limel-tooltip-content --> limel-hotkey
  style limel-menu-item-meta fill:#f9f,stroke:#333,stroke-width:4px
```

----------------------------------------------

*Built with [StencilJS](https://stenciljs.com/)*
