
<!-- Auto Generated Below -->


## Overview

The Badge component can be used to display a notification badge,
optionally with a number or a text label.

A badge only shows a number or a short text, so a screen reader cannot
know what it counts. Use the `description` to say it, for example
"unread emails". A screen reader then reads the full number together with
the description, even when the badge shows an abbreviated number, and users
who hover the badge see the same text in a tooltip.

## Properties

| Property      | Attribute     | Description                     | Type               | Default     |
| ------------- | ------------- | ------------------------------- | ------------------ | ----------- |
| `description` | `description` | {@inheritdoc Badge.description} | `string`           | `undefined` |
| `label`       | `label`       | {@inheritdoc Badge.label}       | `number \| string` | `undefined` |


## Dependencies

### Used by

 - [limel-button-group](../button-group)
 - [limel-chip](../chip)
 - [limel-dock-button](../dock/dock-button)
 - [limel-example-badge-basic](examples)
 - [limel-example-badge-description](examples)
 - [limel-example-badge-number](examples)
 - [limel-example-badge-string](examples)
 - [limel-info-tile](../info-tile)
 - [limel-menu](../menu)
 - [limel-menu-item-meta](../list-item/menu-item-meta)
 - [limel-shortcut](../shortcut)
 - [limel-showcase-card](../../examples/whats-new)
 - [limel-tab-bar](../tab-bar)

### Depends on

- [limel-tooltip](../tooltip)

### Graph
```mermaid
graph TD;
  limel-badge --> limel-tooltip
  limel-tooltip --> limel-portal
  limel-tooltip --> limel-tooltip-content
  limel-tooltip-content --> limel-hotkey
  limel-button-group --> limel-badge
  limel-chip --> limel-badge
  limel-dock-button --> limel-badge
  limel-example-badge-basic --> limel-badge
  limel-example-badge-description --> limel-badge
  limel-example-badge-number --> limel-badge
  limel-example-badge-string --> limel-badge
  limel-info-tile --> limel-badge
  limel-menu --> limel-badge
  limel-menu-item-meta --> limel-badge
  limel-shortcut --> limel-badge
  limel-showcase-card --> limel-badge
  limel-tab-bar --> limel-badge
  style limel-badge fill:#f9f,stroke:#333,stroke-width:4px
```

----------------------------------------------

*Built with [StencilJS](https://stenciljs.com/)*
