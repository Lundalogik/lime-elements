
<!-- Auto Generated Below -->


## Overview

This component can be used on places such as a start page or a dashboard.
Clicking on the component should navigate the user to a new screen,
to which you need to provide a URL, by specifying an `href` for the `link` property.

By default, this navigation will happen within the same browser tab.
However, it is possible to override that behavior, by specifying a `target`
for the `link` property

A shortcut without a `link` is not interactive. It cannot be focused,
and does not look clickable. The same goes for a shortcut that is
`disabled`, or one where the `href` of the `link` can run a script,
such as a `javascript:` URL. Such an `href` is ignored.

To handle a click yourself, for example with a router, still supply
an `href` and call `preventDefault()` on the click. Without an `href`,
the shortcut cannot be focused and does not look clickable. See the
click handler example.

## Properties

| Property   | Attribute  | Description                                                                                                                                                                                                         | Type               | Default     |
| ---------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ | ----------- |
| `badge`    | `badge`    | If specified, will display a notification badge on the shortcut. The badge is also announced by assistive technology, as the last part of the shortcut's accessible name. `0` and an empty string display no badge. | `number \| string` | `undefined` |
| `disabled` | `disabled` | Set to `true` if shortcut is disabled. A disabled shortcut cannot be focused, does not navigate, and does not pass on clicks on it.                                                                                 | `boolean`          | `false`     |
| `icon`     | `icon`     | Name of icon for the shortcut.                                                                                                                                                                                      | `string`           | `undefined` |
| `label`    | `label`    | The text to show below the shortcut. A long label will be truncated. The label, and the `title` of the `link`, are shown in a tooltip when the shortcut is hovered.                                                 | `string`           | `null`      |
| `link`     | --         | If supplied, the shortcut will be a clickable link.                                                                                                                                                                 | `Link`             | `undefined` |


## Dependencies

### Used by

 - [limel-example-shortcut-basic](examples)
 - [limel-example-shortcut-disabled](examples)
 - [limel-example-shortcut-notification](examples)
 - [limel-example-shortcut-styling](examples)
 - [limel-example-shortcut-with-click-handler](examples)

### Depends on

- [limel-tooltip](../tooltip)
- [limel-badge](../badge)
- [limel-icon](../icon)
- [limel-3d-hover-effect-glow](../3d-hover-effect-glow)

### Graph
```mermaid
graph TD;
  limel-shortcut --> limel-tooltip
  limel-shortcut --> limel-badge
  limel-shortcut --> limel-icon
  limel-shortcut --> limel-3d-hover-effect-glow
  limel-tooltip --> limel-portal
  limel-tooltip --> limel-tooltip-content
  limel-tooltip-content --> limel-hotkey
  limel-example-shortcut-basic --> limel-shortcut
  limel-example-shortcut-disabled --> limel-shortcut
  limel-example-shortcut-notification --> limel-shortcut
  limel-example-shortcut-styling --> limel-shortcut
  limel-example-shortcut-with-click-handler --> limel-shortcut
  style limel-shortcut fill:#f9f,stroke:#333,stroke-width:4px
```

----------------------------------------------

*Built with [StencilJS](https://stenciljs.com/)*
