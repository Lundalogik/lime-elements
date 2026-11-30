
<!-- Auto Generated Below -->


## Overview

Example with off-progress steps

Naturally, the Progress Flow component is used to visualize a continuous linear
process. But sometimes such processes can be abrupted, despite the level of progress.

Abruptions can be excluded and displayed separately (not as a part of the flow)
using the `isOffProgress` property.

## Dependencies

### Depends on

- [limel-progress-flow](..)

### Graph
```mermaid
graph TD;
  limel-example-progress-flow-off-progress-steps --> limel-progress-flow
  limel-progress-flow --> limel-progress-flow-item
  limel-progress-flow-item --> limel-icon
  style limel-example-progress-flow-off-progress-steps fill:#f9f,stroke:#333,stroke-width:4px
```

----------------------------------------------

*Built with [StencilJS](https://stenciljs.com/)*
