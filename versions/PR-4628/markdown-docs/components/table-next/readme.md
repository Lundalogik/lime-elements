
<!-- Auto Generated Below -->


## Overview

The table of `limel-table`, drawn on a native `<table>` without Tabulator.

Temporary: `limel-table` draws this component instead of its Tabulator
table when the feature switch `useNewLimelTable` is on. Once the switch is
removed, this becomes `limel-table` itself. Use `limel-table`, not this.

To see the examples of `limel-table` drawn with it, run
`localStorage.setItem('useNewLimelTable', 'true')` and reload the page.
The examples here show what only this table can do, whatever the switch is.

## Properties

| Property             | Attribute             | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Type                                                                   | Default     |
| -------------------- | --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | ----------- |
| `activeRow`          | --                    | Active row in the table                                                                                                                                                                                                                                                                                                                                                                                                                                          | `{ id?: string \| number; }`                                           | `undefined` |
| `aggregates`         | --                    | Column aggregates to be displayed in the table. A column that has its own `aggregator` shows that instead of the value given here.  A value given here, and a sum, average, minimum or maximum that the table works out, is shown with the `formatter` of its column. The formatter gets the total alone, without a row. A count, and what an aggregator function returns, is shown as it is.                                                                    | `ColumnAggregate[]`                                                    | `undefined` |
| `columns`            | --                    | Columns used to display the data                                                                                                                                                                                                                                                                                                                                                                                                                                 | `Column<any>[]`                                                        | `[]`        |
| `data`               | --                    | Data to be displayed in the table. Provide a stable `id` on each row to keep scroll position, focus, and selections intact across updates.  To change a row, give a new object for it. A cell can keep showing its old content when its row object is changed in place.                                                                                                                                                                                          | `object[]`                                                             | `[]`        |
| `emptyMessage`       | `empty-message`       | A message to display when the table has no data                                                                                                                                                                                                                                                                                                                                                                                                                  | `string`                                                               | `undefined` |
| `language`           | `language`            | Defines the language for translations.  Defaults to the `defaultLanguage` of `limel-config`, then to the language of the page, then to English.                                                                                                                                                                                                                                                                                                                  | `"da" \| "de" \| "en" \| "fi" \| "fr" \| "nb" \| "nl" \| "no" \| "sv"` | `undefined` |
| `layout`             | `layout`              | Defines the layout of the table, based on how width of the columns are calculated.  - `default`: makes columns as wide as their contents. - `stretchLastColumn`: makes columns as wide as their contents, stretch the last column to fill up the remaining table width. - `stretchColumns`: stretches all columns to fill the available width when possible. - `lowDensity`: makes columns as wide as their contents, and creates a low density and airy layout. | `"default" \| "lowDensity" \| "stretchColumns" \| "stretchLastColumn"` | `undefined` |
| `loading`            | `loading`             | Set to `true` to trigger loading animation                                                                                                                                                                                                                                                                                                                                                                                                                       | `boolean`                                                              | `false`     |
| `mode`               | `mode`                | Set to either `local` or `remote` to change how the table handles the loaded data. When in `local` mode, all sorting and pagination will be done locally with the data given. When in `remote` mode, the consumer is responsible to give the table new data when a `load` event occurs                                                                                                                                                                           | `"local" \| "remote"`                                                  | `'local'`   |
| `movableColumns`     | `movable-columns`     | Set to `true` to enable reordering of the columns by dragging them                                                                                                                                                                                                                                                                                                                                                                                               | `boolean`                                                              | `undefined` |
| `movableRows`        | `movable-rows`        | Set to `true` to enable reordering of the rows by dragging them. A drag handle will be rendered at the start of each row. Listen for the `reorder` event and update the `data` prop accordingly — the table will not persist the new order on its own.                                                                                                                                                                                                           | `boolean`                                                              | `undefined` |
| `page`               | `page`                | The page to show                                                                                                                                                                                                                                                                                                                                                                                                                                                 | `number`                                                               | `1`         |
| `pageSize`           | `page-size`           | Number of rows per page. A table in `local` mode without a `pageSize` draws all its rows, so give a table with many rows a `pageSize`.                                                                                                                                                                                                                                                                                                                           | `number`                                                               | `undefined` |
| `paginationLocation` | `pagination-location` | Location of the pagination controls. - `top`: Display pagination controls at the top of the table - `bottom`: Display pagination controls at the bottom of the table (default)                                                                                                                                                                                                                                                                                   | `"bottom" \| "top"`                                                    | `'bottom'`  |
| `scrollPosition`     | --                    | Where to scroll to when the first rows are shown. Changing it later does nothing, and a scroll by the user before that wins.                                                                                                                                                                                                                                                                                                                                     | `TableScrollPosition`                                                  | `undefined` |
| `selectable`         | `selectable`          | Enables row selection                                                                                                                                                                                                                                                                                                                                                                                                                                            | `boolean`                                                              | `undefined` |
| `selection`          | --                    | Selected data. Requires `selectable` to be true.                                                                                                                                                                                                                                                                                                                                                                                                                 | `object[]`                                                             | `undefined` |
| `sortableColumns`    | `sortable-columns`    | Set to `false` to disable column sorting through header interactions. Programmatic sorting through the `sorting` prop and `sort` event remains available.                                                                                                                                                                                                                                                                                                        | `boolean`                                                              | `true`      |
| `sorting`            | --                    | The columns to sort by. Rows are ordered by the last item first, and by the items before it where values are equal.  A table in `remote` mode goes to the first page when this changes, unless a new `page` is given together with it.                                                                                                                                                                                                                           | `ColumnSorter[]`                                                       | `[]`        |
| `totalRows`          | `total-rows`          | The number of total rows available for the data. In `remote` mode, `0` also means that the number is not known yet: the table then keeps the page it is on, and does not go back to the first one.                                                                                                                                                                                                                                                               | `number`                                                               | `undefined` |


## Events

| Event                  | Description                                                                                                                                                                                                                                                                                 | Type                                    |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| `activate`             | Emitted when a row is activated. A click on the active row deactivates it, and emits `null`                                                                                                                                                                                                 | `CustomEvent<object>`                   |
| `changeColumns`        | Emitted when the columns have been changed                                                                                                                                                                                                                                                  | `CustomEvent<Column<any>[]>`            |
| `changePage`           | Emitted when a new page has been set                                                                                                                                                                                                                                                        | `CustomEvent<number>`                   |
| `changeScrollPosition` | Emitted when the table has been scrolled, or has gone to the top for a new page or sorting                                                                                                                                                                                                  | `CustomEvent<TableScrollPosition>`      |
| `load`                 | Emitted when `mode` is `remote` and the table is loading new data, also once when the table is created. The consumer is responsible for giving the table new data                                                                                                                           | `CustomEvent<TableParams>`              |
| `reorder`              | Emitted when a row has been reordered via drag-and-drop. The event detail describes which row was moved and where it was placed. The consumer is responsible for updating the `data` prop to reflect the new order; otherwise the next render will revert the row to its original position. | `CustomEvent<RowReorderEvent<unknown>>` |
| `select`               | Emitted when the row selection has been changed                                                                                                                                                                                                                                             | `CustomEvent<object[]>`                 |
| `selectAll`            | Emitted when the select all rows state is toggled                                                                                                                                                                                                                                           | `CustomEvent<boolean>`                  |
| `sort`                 | Emitted when `mode` is `local` the data is sorted                                                                                                                                                                                                                                           | `CustomEvent<ColumnSorter[]>`           |


## Dependencies

### Used by

 - [limel-example-table-formatted-totals](examples)
 - [limel-example-table-keyboard](examples)
 - [limel-table](../table)

### Depends on

- [limel-spinner](../spinner)
- [limel-pagination](../pagination)
- [limel-checkbox](../checkbox)
- [limel-drag-handle](../drag-handle)

### Graph
```mermaid
graph TD;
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
  limel-example-table-formatted-totals --> limel-table-next
  limel-example-table-keyboard --> limel-table-next
  limel-table --> limel-table-next
  style limel-table-next fill:#f9f,stroke:#333,stroke-width:4px
```

----------------------------------------------

*Built with [StencilJS](https://stenciljs.com/)*
