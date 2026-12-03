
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

If a click should act on something other than navigation, such as
opening a dialog, set `clickable` and listen for the `click` event.
To handle navigation yourself, for example with a router, still supply
an `href` and call `preventDefault()` on the click. See the click
handler example.

## Properties

| Property    | Attribute   | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Type                        | Default     |
| ----------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- | ----------- |
| `badge`     | `badge`     | If specified, will display a notification badge on the shortcut. The badge is also announced by assistive technology, as the last part of the shortcut's accessible name. Use a `Badge` to also say what the badge counts, and to give it colors. `0` and an empty string display no badge.                                                                                                                                                                                                                                                                                                                               | `Badge \| number \| string` | `undefined` |
| `clickable` | `clickable` | Set to `true` if the shortcut should act on a click, but has no URL to navigate to. For instance, when a click opens a dialog. Listen for the `click` event on the shortcut itself.  The shortcut then looks and behaves like one with a `link`: it gets a shadow, `cursor: pointer`, and on hover the elevation, the tilt that follows the cursor, and the glow. It can also be reached with the keyboard, where it is announced as a button, and pressing `Enter` or `Space` clicks it.  Has no effect when a `link` is supplied, since the shortcut then is a link. Prefer a `link` whenever there is somewhere to go. | `boolean`                   | `false`     |
| `disabled`  | `disabled`  | Set to `true` if shortcut is disabled. A disabled shortcut cannot be focused, does not navigate, and does not pass on clicks on it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | `boolean`                   | `false`     |
| `icon`      | `icon`      | Name of icon for the shortcut.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | `string`                    | `undefined` |
| `label`     | `label`     | The text to show below the shortcut. A long label will be truncated. The label, and the `title` of the `link`, are shown in a tooltip when the shortcut is hovered.                                                                                                                                                                                                                                                                                                                                                                                                                                                       | `string`                    | `null`      |
| `link`      | --          | If supplied, the shortcut will be a clickable link.  An `href` that is empty, or that can run a script, such as one with the protocol `javascript:`, is ignored, and the shortcut is then not a link.                                                                                                                                                                                                                                                                                                                                                                                                                     | `Link`                      | `undefined` |


## Dependencies

### Used by

 - [limel-example-shortcut-basic](examples)
 - [limel-example-shortcut-clickable](examples)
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
  limel-badge --> limel-tooltip
  limel-example-shortcut-basic --> limel-shortcut
  limel-example-shortcut-clickable --> limel-shortcut
  limel-example-shortcut-disabled --> limel-shortcut
  limel-example-shortcut-notification --> limel-shortcut
  limel-example-shortcut-styling --> limel-shortcut
  limel-example-shortcut-with-click-handler --> limel-shortcut
  style limel-shortcut fill:#f9f,stroke:#333,stroke-width:4px
```

----------------------------------------------

*Built with [StencilJS](https://stenciljs.com/)*
