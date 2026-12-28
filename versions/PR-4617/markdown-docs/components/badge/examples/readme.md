
<!-- Auto Generated Below -->


## Overview

String badges

String labels get truncated if their visual length is longer than
six characters placed side by side (six `0`s to be exact).

When users hover the truncated badge, the complete
`label` will be displayed in a tooltip.

## Dependencies

### Depends on

- [limel-badge](..)

### Graph
```mermaid
graph TD;
  limel-example-badge-string --> limel-badge
  limel-badge --> limel-tooltip
  limel-tooltip --> limel-portal
  limel-tooltip --> limel-tooltip-content
  limel-tooltip-content --> limel-hotkey
  style limel-example-badge-string fill:#f9f,stroke:#333,stroke-width:4px
```

----------------------------------------------

*Built with [StencilJS](https://stenciljs.com/)*
