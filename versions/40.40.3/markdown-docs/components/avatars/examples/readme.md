
<!-- Auto Generated Below -->


## Overview

Styling

Use these CSS custom properties to change how the avatars look:
- `--avatars-size` sets the size of each avatar. The overlap between the
  avatars, and the room they make for the hovered avatar, follow the size,
  so the avatars stay inside the component at any size. Use the slider to
  try it.
- `--avatars-border-radius` sets how round the avatars are.
- `--avatars-border-color` sets the color of the ring around each avatar.
  Set it to the color of the surface that the avatars are on, so that the
  ring looks like a cut-out.
- `--avatars-text-color` sets the color of the text in the `+X` tile.

## Dependencies

### Depends on

- [limel-avatars](..)
- [limel-example-controls](../../../examples)
- [limel-slider](../../slider)

### Graph
```mermaid
graph TD;
  limel-example-avatars-styling --> limel-avatars
  limel-example-avatars-styling --> limel-example-controls
  limel-example-avatars-styling --> limel-slider
  limel-avatars --> limel-badge
  limel-avatars --> limel-tooltip
  limel-avatars --> limel-initials
  limel-avatars --> limel-popover
  limel-avatars --> limel-list
  limel-badge --> limel-tooltip
  limel-tooltip --> limel-portal
  limel-tooltip --> limel-tooltip-content
  limel-tooltip-content --> limel-hotkey
  limel-popover --> limel-portal
  limel-popover --> limel-popover-surface
  limel-slider --> limel-helper-line
  limel-slider --> limel-tooltip
  limel-slider --> limel-notched-outline
  style limel-example-avatars-styling fill:#f9f,stroke:#333,stroke-width:4px
```

----------------------------------------------

*Built with [StencilJS](https://stenciljs.com/)*
