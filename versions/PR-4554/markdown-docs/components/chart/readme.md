
<!-- Auto Generated Below -->


## Overview

A chart is a graphical representation of data, in which
visual symbols such as such bars, dots, lines, or slices, represent
each data point, in comparison to others.

## Properties

| Property                | Attribute                 | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Type                                                                                                                             | Default            |
| ----------------------- | ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| `accessibleItemsLabel`  | `accessible-items-label`  | Helps users of assistive technologies to understand what the items in the chart represent. Defaults to the translation for "items" in the current language.                                                                                                                                                                                                                                                                                                                                                 | `string`                                                                                                                         | `undefined`        |
| `accessibleLabel`       | `accessible-label`        | Helps users of assistive technologies to understand the context of the chart, and what is being displayed.                                                                                                                                                                                                                                                                                                                                                                                                  | `string`                                                                                                                         | `undefined`        |
| `accessibleValuesLabel` | `accessible-values-label` | Helps users of assistive technologies to understand what the values in the chart represent. Defaults to the translation for "value" in the current language. In a chart with series, the series name the columns of values, and this label, when it is set, heads them all.                                                                                                                                                                                                                                 | `string`                                                                                                                         | `undefined`        |
| `axisIncrement`         | `axis-increment`          | Sets the axis increment for `bar`, `dot`, `area`, and `line` charts. When it is not set, or not above zero, the chart works out a step from the values. It also does that when the step would divide the axis into more than 100 parts, so that it does not draw too many lines. Has no effect on other chart types, or when `valueFormat` is `date`, where the axis steps through days, weeks, months or years by itself.                                                                                  | `number`                                                                                                                         | `undefined`        |
| `currency`              | `currency`                | The currency of the values when `valueFormat` is `currency`, as a three-letter code such as `SEK`. Without one, the values are written as numbers.                                                                                                                                                                                                                                                                                                                                                          | `string`                                                                                                                         | `undefined`        |
| `displayAxisLabels`     | `display-axis-labels`     | When set to true, renders visible labels for X and Y axes. Only affects chart types with X and Y axes, such as area, bar, and line charts.                                                                                                                                                                                                                                                                                                                                                                  | `boolean`                                                                                                                        | `false`            |
| `displayItemPercentage` | `display-item-percentage` | Set to `false` to hide the percentage in item tooltips. The percentage is an item's value or range extent as a share of the whole. The whole is `maxValue` when set and the combined items otherwise. Applies to `proportion-bar`, `pie`, `doughnut`, and `ring` charts.                                                                                                                                                                                                                                    | `boolean`                                                                                                                        | `true`             |
| `displayItemText`       | `display-item-text`       | Makes the `text` of chart items constantly visible, By default, item texts are displayed in a tooltip, when the item is hovered or focused. Only affects chart types with X and Y axes, such as area, bar, and line charts.                                                                                                                                                                                                                                                                                 | `boolean`                                                                                                                        | `false`            |
| `displayItemValue`      | `display-item-value`      | Makes the `value` (or `formattedValue`) of chart items constantly visible, By default, item values are displayed in a tooltip, when the item is hovered or focused. Only affects chart types with X and Y axes, such as area, bar, and line charts.                                                                                                                                                                                                                                                         | `boolean`                                                                                                                        | `false`            |
| `items`                 | --                        | List of items in the chart, each representing a data point.                                                                                                                                                                                                                                                                                                                                                                                                                                                 | `ChartItem<number \| [number, number]>[]`                                                                                        | `undefined`        |
| `language`              | `language`                | Defines the language for translations, and for the way values are written, such as `1 234,5` in Swedish.  Defaults to the `defaultLanguage` of `limel-config`, then to the language of the page, then to English.                                                                                                                                                                                                                                                                                           | `"da" \| "de" \| "en" \| "fi" \| "fr" \| "nb" \| "nl" \| "no" \| "sv"`                                                           | `undefined`        |
| `loading`               | `loading`                 | Indicates whether the chart is in a loading state.                                                                                                                                                                                                                                                                                                                                                                                                                                                          | `boolean`                                                                                                                        | `false`            |
| `maxValue`              | `max-value`               | Sets the value used to scale item values. For `proportion-bar`, `pie`, `doughnut`, and `ring`, it is the denominator used as the whole. It defaults to the combined item values or range extents. The combined size can exceed `maxValue` and produce a total above 100%. For `bar`, `dot`, `area`, and `line`, it is the requested upper bound. The chart can round that bound up to the next `axisIncrement`, or to the end of its day when `valueFormat` is `date`. Has no effect on `nps` or `scatter`. | `number`                                                                                                                         | `undefined`        |
| `orientation`           | `orientation`             | Defines whether the chart is intended to be displayed wide or tall. Does not have any effect on chart types which generate circular forms.                                                                                                                                                                                                                                                                                                                                                                  | `"landscape" \| "portrait"`                                                                                                      | `'landscape'`      |
| `series`                | --                        | Groups of items that are drawn side by side, each in a color of its own, such as the revenue and the costs of each month. Items of different series that have the same `text` are drawn together, at the same place on the axis. When there are two series or more, a legend names them.  `bar`, `dot`, `line`, and `area` charts draw `series` instead of `items`. Other types draw `items`, or the items of the first series when `items` is not set.                                                     | `ChartSeries[]`                                                                                                                  | `undefined`        |
| `stacked`               | `stacked`                 | Stacks the `series` on each other, so that each place on the axis shows their total, such as the revenue of each product, which adds up to the revenue of the month. Positive and negative values are stacked on their own side of zero, and a range adds its extent to the stack. Applies to `bar`, `line`, and `area` charts, but not when `valueFormat` is `date`.                                                                                                                                       | `boolean`                                                                                                                        | `false`            |
| `type`                  | `type`                    | Defines how items are visualized in the chart. `stacked-bar` is the old name of `proportion-bar`. It still works, but logs a warning.                                                                                                                                                                                                                                                                                                                                                                       | `"area" \| "bar" \| "dot" \| "doughnut" \| "line" \| "nps" \| "pie" \| "proportion-bar" \| "ring" \| "scatter" \| "stacked-bar"` | `'proportion-bar'` |
| `valueFormat`           | `value-format`            | Defines how values are written: as numbers, as percentages where `0.25` is `25 %`, as amounts of `currency`, or as dates. With `date`, each value is a date in milliseconds since 1970, and the value axis steps through days, weeks, months or years. The axes, the values shown with `displayItemValue`, the tooltips, and the screen reader table all follow it, in the chart's `language`. An item's `formattedValue` is shown as it is.                                                                | `"currency" \| "date" \| "number" \| "percent"`                                                                                  | `'number'`         |


## Events

| Event      | Description                                                                                                                                                                                                                                                     | Type                                                 |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| `interact` | Fired when a chart item with `clickable` set to `true` is clicked. The detail is the item itself, the same object as in `items` or in `series`, so a chart with series can tell which series the item belongs to by comparing it with the items of each series. | `CustomEvent<ChartItem<number \| [number, number]>>` |


## Dependencies

### Used by

 - [limel-example-chart-accessibility](examples)
 - [limel-example-chart-axis-increment](examples)
 - [limel-example-chart-axis-labels](examples)
 - [limel-example-chart-clickable-items](examples)
 - [limel-example-chart-display-item-percentage](examples)
 - [limel-example-chart-max-value](examples)
 - [limel-example-chart-multi-axis](examples)
 - [limel-example-chart-multi-axis-area-with-negative-start-values](examples)
 - [limel-example-chart-multi-axis-with-negative-start-values](examples)
 - [limel-example-chart-orientation](examples)
 - [limel-example-chart-series](examples)
 - [limel-example-chart-series-stacked](examples)
 - [limel-example-chart-styling](examples)
 - [limel-example-chart-type-area](examples)
 - [limel-example-chart-type-bar](examples)
 - [limel-example-chart-type-dot](examples)
 - [limel-example-chart-type-doughnut](examples)
 - [limel-example-chart-type-gantt](examples)
 - [limel-example-chart-type-line](examples)
 - [limel-example-chart-type-nps](examples)
 - [limel-example-chart-type-pie](examples)
 - [limel-example-chart-type-proportion-bar](examples)
 - [limel-example-chart-type-ring](examples)
 - [limel-example-chart-type-scatter](examples)
 - [limel-example-chart-type-scatter-negative](examples)
 - [limel-example-chart-value-format](examples)
 - [limel-example-chart-value-format-date](examples)
 - [limel-example-info-tile-primary-slot](../info-tile/examples)
 - [limel-whats-new-example-chart-scatter](../../examples/whats-new/examples)
 - [limel-whats-new-example-chart-series](../../examples/whats-new/examples)
 - [limel-whats-new-example-chart-value-format](../../examples/whats-new/examples)

### Depends on

- [limel-spinner](../spinner)

### Graph
```mermaid
graph TD;
  limel-chart --> limel-spinner
  limel-example-chart-accessibility --> limel-chart
  limel-example-chart-axis-increment --> limel-chart
  limel-example-chart-axis-labels --> limel-chart
  limel-example-chart-clickable-items --> limel-chart
  limel-example-chart-display-item-percentage --> limel-chart
  limel-example-chart-max-value --> limel-chart
  limel-example-chart-multi-axis --> limel-chart
  limel-example-chart-multi-axis-area-with-negative-start-values --> limel-chart
  limel-example-chart-multi-axis-with-negative-start-values --> limel-chart
  limel-example-chart-orientation --> limel-chart
  limel-example-chart-series --> limel-chart
  limel-example-chart-series-stacked --> limel-chart
  limel-example-chart-styling --> limel-chart
  limel-example-chart-type-area --> limel-chart
  limel-example-chart-type-bar --> limel-chart
  limel-example-chart-type-dot --> limel-chart
  limel-example-chart-type-doughnut --> limel-chart
  limel-example-chart-type-gantt --> limel-chart
  limel-example-chart-type-line --> limel-chart
  limel-example-chart-type-nps --> limel-chart
  limel-example-chart-type-pie --> limel-chart
  limel-example-chart-type-proportion-bar --> limel-chart
  limel-example-chart-type-ring --> limel-chart
  limel-example-chart-type-scatter --> limel-chart
  limel-example-chart-type-scatter-negative --> limel-chart
  limel-example-chart-value-format --> limel-chart
  limel-example-chart-value-format-date --> limel-chart
  limel-example-info-tile-primary-slot --> limel-chart
  limel-whats-new-example-chart-scatter --> limel-chart
  limel-whats-new-example-chart-series --> limel-chart
  limel-whats-new-example-chart-value-format --> limel-chart
  style limel-chart fill:#f9f,stroke:#333,stroke-width:4px
```

----------------------------------------------

*Built with [StencilJS](https://stenciljs.com/)*
