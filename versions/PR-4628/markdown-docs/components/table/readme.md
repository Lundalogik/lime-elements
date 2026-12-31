
<!-- Auto Generated Below -->


## Properties

| Property             | Attribute             | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Type                                                                   | Default     |
| -------------------- | --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | ----------- |
| `activeRow`          | --                    | Active row in the table                                                                                                                                                                                                                                                                                                                                                                                                                                          | `{ id?: string \| number; }`                                           | `undefined` |
| `aggregates`         | --                    | Column aggregates to be displayed in the table                                                                                                                                                                                                                                                                                                                                                                                                                   | `ColumnAggregate[]`                                                    | `undefined` |
| `columns`            | --                    | Columns used to display the data                                                                                                                                                                                                                                                                                                                                                                                                                                 | `Column<any>[]`                                                        | `[]`        |
| `data`               | --                    | Data to be displayed in the table. Provide a stable `id` on each row to keep scroll position, focus, and selections intact across updates.                                                                                                                                                                                                                                                                                                                       | `object[]`                                                             | `[]`        |
| `emptyMessage`       | `empty-message`       | A message to display when the table has no data                                                                                                                                                                                                                                                                                                                                                                                                                  | `string`                                                               | `undefined` |
| `language`           | `language`            | Defines the language for translations.  Defaults to the `defaultLanguage` of `limel-config`, then to the language of the page, then to English.                                                                                                                                                                                                                                                                                                                  | `"da" \| "de" \| "en" \| "fi" \| "fr" \| "nb" \| "nl" \| "no" \| "sv"` | `undefined` |
| `layout`             | `layout`              | Defines the layout of the table, based on how width of the columns are calculated.  - `default`: makes columns as wide as their contents. - `stretchLastColumn`: makes columns as wide as their contents, stretch the last column to fill up the remaining table width. - `stretchColumns`: stretches all columns to fill the available width when possible. - `lowDensity`: makes columns as wide as their contents, and creates a low density and airy layout. | `"default" \| "lowDensity" \| "stretchColumns" \| "stretchLastColumn"` | `undefined` |
| `loading`            | `loading`             | Set to `true` to trigger loading animation                                                                                                                                                                                                                                                                                                                                                                                                                       | `boolean`                                                              | `false`     |
| `mode`               | `mode`                | Set to either `local` or `remote` to change how the table handles the loaded data. When in `local` mode, all sorting and pagination will be done locally with the data given. When in `remote` mode, the consumer is responsible to give the table new data when a `load` event occurs                                                                                                                                                                           | `"local" \| "remote"`                                                  | `'local'`   |
| `movableColumns`     | `movable-columns`     | Set to `true` to enable reordering of the columns by dragging them                                                                                                                                                                                                                                                                                                                                                                                               | `boolean`                                                              | `undefined` |
| `movableRows`        | `movable-rows`        | Set to `true` to enable reordering of the rows by dragging them. A drag handle will be rendered at the start of each row. Listen for the `reorder` event and update the `data` prop accordingly — the table will not persist the new order on its own.                                                                                                                                                                                                           | `boolean`                                                              | `undefined` |
| `page`               | `page`                | The page to show                                                                                                                                                                                                                                                                                                                                                                                                                                                 | `number`                                                               | `1`         |
| `pageSize`           | `page-size`           | Number of rows per page                                                                                                                                                                                                                                                                                                                                                                                                                                          | `number`                                                               | `undefined` |
| `paginationLocation` | `pagination-location` | Location of the pagination controls. - `top`: Display pagination controls at the top of the table - `bottom`: Display pagination controls at the bottom of the table (default)                                                                                                                                                                                                                                                                                   | `"bottom" \| "top"`                                                    | `'bottom'`  |
| `scrollPosition`     | --                    | Where to scroll to when the first rows are shown, such as the last position you got from `changeScrollPosition` before the user left. Changing it later does nothing, and if the user scrolls before the rows are shown, the table stays where the user put it.  Only the table behind the `useNewLimelTable` feature switch uses this.                                                                                                                          | `TableScrollPosition`                                                  | `undefined` |
| `selectable`         | `selectable`          | Enables row selection                                                                                                                                                                                                                                                                                                                                                                                                                                            | `boolean`                                                              | `undefined` |
| `selection`          | --                    | Selected data. Requires `selectable` to be true.                                                                                                                                                                                                                                                                                                                                                                                                                 | `object[]`                                                             | `undefined` |
| `sortableColumns`    | `sortable-columns`    | Set to `false` to disable column sorting through header interactions. Programmatic sorting through the `sorting` prop and `sort` event remains available.                                                                                                                                                                                                                                                                                                        | `boolean`                                                              | `true`      |
| `sorting`            | --                    | The initial sorted columns                                                                                                                                                                                                                                                                                                                                                                                                                                       | `ColumnSorter[]`                                                       | `[]`        |
| `totalRows`          | `total-rows`          | The number of total rows available for the data                                                                                                                                                                                                                                                                                                                                                                                                                  | `number`                                                               | `undefined` |


## Events

| Event                  | Description                                                                                                                                                                                                                                                                                                                                                                         | Type                                    |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| `activate`             | Emitted when a row is activated                                                                                                                                                                                                                                                                                                                                                     | `CustomEvent<object>`                   |
| `changeColumns`        | Emitted when the columns have been changed                                                                                                                                                                                                                                                                                                                                          | `CustomEvent<Column<any>[]>`            |
| `changePage`           | Emitted when a new page has been set                                                                                                                                                                                                                                                                                                                                                | `CustomEvent<number>`                   |
| `changeScrollPosition` | Emitted when the table has been scrolled, with the position it is at now. Save it, and give it back as `scrollPosition` to take the user to the same place. It is also emitted when a new page or sorting takes the table to the top, even if it is there already, and then after `changePage` and `load`.  Only the table behind the `useNewLimelTable` feature switch emits this. | `CustomEvent<TableScrollPosition>`      |
| `load`                 | Emitted when `mode` is `remote` and the table is loading new data. The consumer is responsible for giving the table new data                                                                                                                                                                                                                                                        | `CustomEvent<TableParams>`              |
| `reorder`              | Emitted when a row has been reordered via drag-and-drop. The event detail describes which row was moved and where it was placed. The consumer is responsible for updating the `data` prop to reflect the new order; otherwise the next render will revert the row to its original position.                                                                                         | `CustomEvent<RowReorderEvent<unknown>>` |
| `select`               | Emitted when the row selection has been changed                                                                                                                                                                                                                                                                                                                                     | `CustomEvent<object[]>`                 |
| `selectAll`            | Emitted when the select all rows state is toggled                                                                                                                                                                                                                                                                                                                                   | `CustomEvent<boolean>`                  |
| `sort`                 | Emitted when `mode` is `local` the data is sorted                                                                                                                                                                                                                                                                                                                                   | `CustomEvent<ColumnSorter[]>`           |


## Dependencies

### Used by

 - [limel-example-table-activate-row](examples)
 - [limel-example-table-basic](examples)
 - [limel-example-table-custom-components](examples)
 - [limel-example-table-default-sorted](examples)
 - [limel-example-table-header-menu](examples)
 - [limel-example-table-interactive-rows](examples)
 - [limel-example-table-layout-default](examples)
 - [limel-example-table-layout-low-density](examples)
 - [limel-example-table-layout-stretch-columns](examples)
 - [limel-example-table-layout-stretch-last-column](examples)
 - [limel-example-table-local](examples)
 - [limel-example-table-movable-columns](examples)
 - [limel-example-table-movable-rows](examples)
 - [limel-example-table-pagination](examples)
 - [limel-example-table-remote](examples)
 - [limel-example-table-selectable-rows](examples)
 - [limel-example-table-sorting-disabled](examples)

### Depends on

- [limel-spinner](../spinner)
- [limel-table-next](../table-next)
- [limel-checkbox](../checkbox)

### Graph
```mermaid
graph TD;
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
  limel-example-table-activate-row --> limel-table
  limel-example-table-basic --> limel-table
  limel-example-table-custom-components --> limel-table
  limel-example-table-default-sorted --> limel-table
  limel-example-table-header-menu --> limel-table
  limel-example-table-interactive-rows --> limel-table
  limel-example-table-layout-default --> limel-table
  limel-example-table-layout-low-density --> limel-table
  limel-example-table-layout-stretch-columns --> limel-table
  limel-example-table-layout-stretch-last-column --> limel-table
  limel-example-table-local --> limel-table
  limel-example-table-movable-columns --> limel-table
  limel-example-table-movable-rows --> limel-table
  limel-example-table-pagination --> limel-table
  limel-example-table-remote --> limel-table
  limel-example-table-selectable-rows --> limel-table
  limel-example-table-sorting-disabled --> limel-table
  style limel-table fill:#f9f,stroke:#333,stroke-width:4px
```

----------------------------------------------

*Built with [StencilJS](https://stenciljs.com/)*
