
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

| Property      | Attribute     | Description                                                                                                                                                                                                                                                                                                                                            | Type               | Default     |
| ------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------ | ----------- |
| `description` | `description` | Says what the badge is about, for example "unread emails". Screen readers read it after the label: the full number, not the abbreviated one, and the same text is shown in a tooltip on hover. Without a `label`, the description alone is read and shown, which makes it possible to describe a badge that is only a dot, for example "New activity". | `string`           | `undefined` |
| `label`       | `label`       | Label to display in the badge. Numeric labels larger than 999 will be rounded and abbreviated. String labels get truncated if their length is longer than six characters.                                                                                                                                                                              | `number \| string` | `undefined` |


## Dependencies

### Used by

 - [limel-avatars](../avatars)
 - [limel-button-group](../button-group)
 - [limel-chip](../chip)
 - [limel-dock-button](../dock/dock-button)
 - [limel-example-badge-basic](examples)
 - [limel-example-badge-colors](examples)
 - [limel-example-badge-description](examples)
 - [limel-example-badge-max-width](examples)
 - [limel-example-badge-number](examples)
 - [limel-example-badge-string](examples)
 - [limel-info-tile](../info-tile)
 - [limel-menu](../menu)
 - [limel-menu-item-meta](../list-item/menu-item-meta)
 - [limel-shortcut](../shortcut)
 - [limel-showcase-card](../../examples/whats-new)
 - [limel-tab-bar](../tab-bar)
 - [limel-whats-new-example-badge-description](../../examples/whats-new/examples)

### Depends on

- [limel-tooltip](../tooltip)

### Graph
```mermaid
graph TD;
  limel-badge --> limel-tooltip
  limel-tooltip --> limel-portal
  limel-tooltip --> limel-tooltip-content
  limel-tooltip-content --> limel-hotkey
  limel-avatars --> limel-badge
  limel-button-group --> limel-badge
  limel-chip --> limel-badge
  limel-dock-button --> limel-badge
  limel-example-badge-basic --> limel-badge
  limel-example-badge-colors --> limel-badge
  limel-example-badge-description --> limel-badge
  limel-example-badge-max-width --> limel-badge
  limel-example-badge-number --> limel-badge
  limel-example-badge-string --> limel-badge
  limel-info-tile --> limel-badge
  limel-menu --> limel-badge
  limel-menu-item-meta --> limel-badge
  limel-shortcut --> limel-badge
  limel-showcase-card --> limel-badge
  limel-tab-bar --> limel-badge
  limel-whats-new-example-badge-description --> limel-badge
  style limel-badge fill:#f9f,stroke:#333,stroke-width:4px
```

----------------------------------------------

*Built with [StencilJS](https://stenciljs.com/)*
