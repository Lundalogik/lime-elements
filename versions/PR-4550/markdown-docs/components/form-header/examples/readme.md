
<!-- Auto Generated Below -->


## Overview

Heading level
The `headingLevel` decides which of the heading elements, from `h1` to
`h6`, draws the heading. `limel-form` sets it by how deep a section is, so
that a screen reader announces the sections, and the sections inside them,
at the right level.

## Dependencies

### Depends on

- [limel-form-header](..)

### Graph
```mermaid
graph TD;
  limel-example-form-header-heading-level --> limel-form-header
  limel-form-header --> limel-help
  limel-form-header --> limel-markdown
  limel-help --> limel-popover
  limel-help --> limel-help-content
  limel-popover --> limel-portal
  limel-popover --> limel-popover-surface
  limel-help-content --> limel-markdown
  style limel-example-form-header-heading-level fill:#f9f,stroke:#333,stroke-width:4px
```

----------------------------------------------

*Built with [StencilJS](https://stenciljs.com/)*
