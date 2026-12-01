# limel-table during the feature switch

`limel-table` draws one of two tables, chosen by the feature switch
`useNewLimelTable` (read from `Config.featureSwitches`):

- switch off: the Tabulator table in this folder (`table.tsx` and the
  files it uses)
- switch on: `limel-table-next` in `src/components/table-next/`

The Tabulator table gets no fixes and no features. Make changes in
`limel-table-next`. The only exception is a bug that hits customers who
still use the Tabulator table: fix it in both tables, and add it to the
list "Fixes made to both tables" in
https://github.com/Lundalogik/crm-client/issues/1627.

Shared by both tables, and fine to change: `table.types.ts`, `layout.ts`
and the examples. `new-table.ts` and `table-switch.e2e.tsx` belong to the
switch and go away with it.
