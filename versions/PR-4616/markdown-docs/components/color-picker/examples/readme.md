
<!-- Auto Generated Below -->


## Overview

Custom palette example
You can easily provide your own array of colors, to be rendered
as a palette of swatches. To improve accessibility, we recommend that you
also provide a name for each color, which will be used as tooltip
and screen reader text.

:::note
The number of provided colors will determine the number of columns
in the palette.

However, if the provided array includes many colors,
the grid will render at the maximum only 25 columns to avoid
unusable UI.

If you want to control the number of columns, you can
use the `paletteColumnCount` prop.
:::

## Dependencies

### Depends on

- [limel-color-picker](..)
- [limel-example-controls](../../../examples)
- [limel-checkbox](../../checkbox)

### Graph
```mermaid
graph TD;
  limel-example-color-picker-custom-palette --> limel-color-picker
  limel-example-color-picker-custom-palette --> limel-example-controls
  limel-example-color-picker-custom-palette --> limel-checkbox
  limel-color-picker --> limel-tooltip
  limel-color-picker --> limel-popover
  limel-color-picker --> limel-color-picker-palette
  limel-color-picker --> limel-input-field
  limel-tooltip --> limel-portal
  limel-tooltip --> limel-tooltip-content
  limel-tooltip-content --> limel-hotkey
  limel-popover --> limel-portal
  limel-popover --> limel-popover-surface
  limel-color-picker-palette --> limel-input-field
  limel-input-field --> limel-helper-line
  limel-input-field --> limel-icon
  limel-input-field --> limel-portal
  limel-input-field --> limel-menu-surface
  limel-input-field --> limel-list
  limel-input-field --> limel-notched-outline
  limel-checkbox --> limel-dynamic-label
  limel-checkbox --> limel-helper-line
  limel-dynamic-label --> limel-icon
  style limel-example-color-picker-custom-palette fill:#f9f,stroke:#333,stroke-width:4px
```

----------------------------------------------

*Built with [StencilJS](https://stenciljs.com/)*
