
<!-- Auto Generated Below -->


## Overview

A handle on an edge of an element. The user drags it, or presses the arrow
keys while it has focus, to resize the element.

The handle does not resize the element. It emits `changeSize` with the size
that the user asks for, and your code limits it and applies it. Give the new
size back to the handle as `value`.

Place the handle as a direct child of the element that it resizes, and give
the element a `position` other than `static`.

## Accessibility
The handle can be reached with the <kbd>Tab</kbd> key. It is named after
`resizableRegionLabel`, and a tooltip tells how to resize it. The name and
the tooltip are translated.

## Properties

| Property               | Attribute                | Description                                                                                                                                                                                                                                                                                                                                                                                                              | Type                                                                   | Default     |
| ---------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------- | ----------- |
| `language`             | `language`               | Defines the language for translations.  Defaults to the `defaultLanguage` of `limel-config`, then to the language of the page, then to English.                                                                                                                                                                                                                                                                          | `"da" \| "de" \| "en" \| "fi" \| "fr" \| "nb" \| "nl" \| "no" \| "sv"` | `undefined` |
| `location`             | `location`               | The edge of the element where the handle sits. A handle on the `left` or the `right` edge resizes the width, and a handle on the `top` or the `bottom` edge resizes the height.                                                                                                                                                                                                                                          | `"bottom" \| "left" \| "right" \| "top"`                               | `'left'`    |
| `max`                  | `max`                    | The largest size that the element can have, in pixels. Screen readers announce it. The handle does not enforce it, so limit the size that `changeSize` emits in your own code.                                                                                                                                                                                                                                           | `number`                                                               | `undefined` |
| `min`                  | `min`                    | The smallest size that the element can have, in pixels. Screen readers announce it. The handle does not enforce it, so limit the size that `changeSize` emits in your own code.                                                                                                                                                                                                                                          | `number`                                                               | `undefined` |
| `resizableRegionLabel` | `resizable-region-label` | The name of the region that the handle resizes, for example `side panel`. The accessible name of the handle is "Resize" followed by this name, for example "Resize side panel". When no name is set, the handle is named "Resize this region".  Write the name in the language that is set in `language`, in the form that reads right after "Resize", for example `side panel` in English and `sidopanelen` in Swedish. | `string`                                                               | `undefined` |
| `value`                | `value`                  | The current size of the element, in pixels: the width when `location` is `left` or `right`, and the height when it is `top` or `bottom`.  Screen readers announce it as the current value of the handle. Keep it in step with the size of the element.                                                                                                                                                                   | `number`                                                               | `undefined` |


## Events

| Event        | Description                                                                                                                                                                                                                                                                             | Type                  |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- |
| `changeSize` | Emitted on each pointer move during a drag, and on each arrow key press. The detail is the size that the user asks for, in pixels. It includes padding and borders, so the element must use `box-sizing: border-box`. Limit it, apply it to the element, and set the result as `value`. | `CustomEvent<number>` |
| `endResize`  | Emitted after the last `changeSize` when the user has finished a resize: when the pointer is released after it has moved, and after each arrow key press. Pressing and releasing the handle without moving it emits nothing.                                                            | `CustomEvent<void>`   |


## Dependencies

### Used by

 - [limel-example-resize-handle-accessibility](examples)
 - [limel-example-resize-handle-basic](examples)
 - [limel-example-resize-handle-grab-area](examples)
 - [limel-example-resize-handle-locations](examples)
 - [limel-side-panel](../side-panel)

### Depends on

- [limel-tooltip](../tooltip)

### Graph
```mermaid
graph TD;
  limel-resize-handle --> limel-tooltip
  limel-tooltip --> limel-portal
  limel-tooltip --> limel-tooltip-content
  limel-tooltip-content --> limel-hotkey
  limel-example-resize-handle-accessibility --> limel-resize-handle
  limel-example-resize-handle-basic --> limel-resize-handle
  limel-example-resize-handle-grab-area --> limel-resize-handle
  limel-example-resize-handle-locations --> limel-resize-handle
  limel-side-panel --> limel-resize-handle
  style limel-resize-handle fill:#f9f,stroke:#333,stroke-width:4px
```

----------------------------------------------

*Built with [StencilJS](https://stenciljs.com/)*
