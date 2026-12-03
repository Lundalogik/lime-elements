
<!-- Auto Generated Below -->


## Overview

Example with click handler

An application that has its own router can handle the navigation itself,
to avoid reloading the whole page. To do that, still supply an `href`
for the `link`. Without one, the shortcut cannot be focused with the
keyboard and does not look clickable.

In the click handler, let the browser do its work when the user holds
down a modifier key (`Ctrl`, `Shift`, `Alt` or `Cmd`) while clicking,
for example to open the link in a new tab. Otherwise, call
`preventDefault()` on the event, and navigate with the router.

A disabled shortcut does not pass on clicks, so the handler does not
need to check for that.

If the click does not lead anywhere, such as when it opens a dialog,
use `clickable` instead of a placeholder `href`. See the clickable
example.

## Dependencies

### Depends on

- [limel-shortcut](..)

### Graph
```mermaid
graph TD;
  limel-example-shortcut-with-click-handler --> limel-shortcut
  limel-shortcut --> limel-tooltip
  limel-shortcut --> limel-badge
  limel-shortcut --> limel-icon
  limel-shortcut --> limel-3d-hover-effect-glow
  limel-tooltip --> limel-portal
  limel-tooltip --> limel-tooltip-content
  limel-tooltip-content --> limel-hotkey
  limel-badge --> limel-tooltip
  style limel-example-shortcut-with-click-handler fill:#f9f,stroke:#333,stroke-width:4px
```

----------------------------------------------

*Built with [StencilJS](https://stenciljs.com/)*
