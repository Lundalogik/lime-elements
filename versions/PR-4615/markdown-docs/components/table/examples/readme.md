
<!-- Auto Generated Below -->


## Overview

Selectable rows with updating aggregates

Set `selectable` to `true` to add a checkbox to the start of each row, and
one in the header that selects all rows.

- When the user ticks or unticks a checkbox, the table emits `select` with
all the rows that are now selected.
- Holding <kbd>Shift</kbd> while clicking a checkbox selects or unselects
all the rows between it and the checkbox that was clicked before.
- The checkbox in the header selects all the rows in `data`, also those on
other pages, or clears the selection. It emits `select` first, and then
`selectAll` with `true` or `false`.

Keep the selection in your own state and give it back to the table as
`selection`. You can also set `selection` yourself, as the buttons below do.
The table finds the selected rows by their `id`, so give every row one.

A click on a checkbox does not activate the row, so selecting and activating
work side by side, as in this example.

The row below the others shows the values given in `aggregates`, each one
under the column with the same `field`. In this example they are worked out
again every time the selection changes, so they describe the selected rows,
or all the rows when none is selected.

## Dependencies

### Depends on

- [limel-table](..)
- [limel-example-controls](../../../examples)
- [limel-button](../../button)
- [limel-example-value](../../../examples)
- [limel-example-event-printer](../../../examples)

### Graph
```mermaid
graph TD;
  limel-example-table-selectable-rows --> limel-table
  limel-example-table-selectable-rows --> limel-example-controls
  limel-example-table-selectable-rows --> limel-button
  limel-example-table-selectable-rows --> limel-example-value
  limel-example-table-selectable-rows --> limel-example-event-printer
  limel-table --> limel-spinner
  limel-table --> limel-table-next
  limel-table --> limel-checkbox
  limel-table-next --> limel-spinner
  limel-table-next --> limel-pagination
  limel-table-next --> limel-checkbox
  limel-table-next --> limel-drag-handle
  limel-pagination --> limel-popover
  limel-pagination --> limel-pagination-jump
  limel-pagination --> limel-spinner
  limel-pagination --> limel-tooltip
  limel-popover --> limel-portal
  limel-popover --> limel-popover-surface
  limel-pagination-jump --> limel-input-field
  limel-pagination-jump --> limel-button
  limel-input-field --> limel-helper-line
  limel-input-field --> limel-icon
  limel-input-field --> limel-portal
  limel-input-field --> limel-menu-surface
  limel-input-field --> limel-list
  limel-input-field --> limel-notched-outline
  limel-button --> limel-icon
  limel-button --> limel-spinner
  limel-tooltip --> limel-portal
  limel-tooltip --> limel-tooltip-content
  limel-tooltip-content --> limel-hotkey
  limel-checkbox --> limel-dynamic-label
  limel-checkbox --> limel-helper-line
  limel-dynamic-label --> limel-icon
  limel-drag-handle --> limel-tooltip
  style limel-example-table-selectable-rows fill:#f9f,stroke:#333,stroke-width:4px
```

----------------------------------------------

*Built with [StencilJS](https://stenciljs.com/)*
