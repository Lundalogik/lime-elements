
<!-- Auto Generated Below -->


## Overview

Formatted Totals

A column can show a total below its rows. Set its `aggregator` to one of the
built-in ones, and the table works out the total for you.

If the column also has a `formatter`, a sum, average, minimum or maximum is
shown with it, so that the total looks like the values above it. A count is
not formatted, because it is a number of rows: three invoices are not "3 kr".

:::note
A formatter normally gets the value and the row. A total does not belong to
any row, so for a total the formatter gets the value alone. If your
formatter reads the row, make sure that it also works without one.
:::

In this example, you can try the different totals for the "Amount" column.

## Dependencies

### Depends on

- [limel-table-next](..)
- [limel-example-controls](../../../examples)
- [limel-select](../../select)

### Graph
```mermaid
graph TD;
  limel-example-table-formatted-totals --> limel-table-next
  limel-example-table-formatted-totals --> limel-example-controls
  limel-example-table-formatted-totals --> limel-select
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
  limel-select --> limel-notched-outline
  limel-select --> limel-icon
  limel-select --> limel-helper-line
  limel-select --> limel-portal
  limel-select --> limel-menu-surface
  limel-select --> limel-list
  style limel-example-table-formatted-totals fill:#f9f,stroke:#333,stroke-width:4px
```

----------------------------------------------

*Built with [StencilJS](https://stenciljs.com/)*
