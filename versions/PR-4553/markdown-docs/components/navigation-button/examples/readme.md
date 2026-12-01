
<!-- Auto Generated Below -->


## Overview

`type="newTab"`
Indicates that the content it belongs to will be opened in a new
browser tab.
:::note
When the button has an `href`, this type automatically sets
`target="_blank"` on the link, so you do not need to do anything more
to open it in a new tab.

Without an `href`, the button does not open anything by itself. Prefer
the link for this type, so that the browser and screen readers treat it
as one.
:::

## Dependencies

### Depends on

- [limel-navigation-button](..)

### Graph
```mermaid
graph TD;
  limel-example-navigation-button-new-tab --> limel-navigation-button
  limel-navigation-button --> limel-tooltip
  limel-tooltip --> limel-portal
  limel-tooltip --> limel-tooltip-content
  limel-tooltip-content --> limel-hotkey
  style limel-example-navigation-button-new-tab fill:#f9f,stroke:#333,stroke-width:4px
```

----------------------------------------------

*Built with [StencilJS](https://stenciljs.com/)*
