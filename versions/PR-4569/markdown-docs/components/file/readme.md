
<!-- Auto Generated Below -->


## Overview

This component lets end-users select a *single* file from their device
storage. Regardless of the user's device or operating system, this component
opens up a file picker dialog that allows the user to choose a file.

## Using correct labels

This file picker can be used in different contexts. The component's distinct
visual design including the upload icon hints end-users that this is not a
normal input field like other fields in the form for example.

:::important
you need to use a descriptive `label` that clarifies the
functionality of the file picker, and/or provides users with clear
instructions.

Depending on the context, you may need to avoid labels such as:
- File
- Document

and instead consider using labels like:
- Attach a file
- Upload a file
- Choose a document
- Choose a file

and similar phrases...
:::

## Properties

| Property      | Attribute     | Description                                                                                                                                                                                                                                                                      | Type                                                                                                                                                                | Default     |
| ------------- | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| `accept`      | `accept`      | The [accepted file types](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/input/file#unique_file_type_specifiers)                                                                                                                                                      | `string`                                                                                                                                                            | `'*'`       |
| `disabled`    | `disabled`    | True if the input should be disabled                                                                                                                                                                                                                                             | `boolean`                                                                                                                                                           | `false`     |
| `helperText`  | `helper-text` | Optional helper text to display below the component.                                                                                                                                                                                                                             | `string`                                                                                                                                                            | `undefined` |
| `invalid`     | `invalid`     | Set to `true` to indicate that the current value of the chosen file is invalid.                                                                                                                                                                                                  | `boolean`                                                                                                                                                           | `false`     |
| `label`       | `label`       | The input label.                                                                                                                                                                                                                                                                 | `string`                                                                                                                                                            | `undefined` |
| `language`    | `language`    | Defines the localisation for translations.  Defaults to the `defaultLanguage` of `limel-config`, then to the language of the page, then to English.                                                                                                                              | `"da" \| "de" \| "en" \| "fi" \| "fr" \| "nb" \| "nl" \| "no" \| "sv"`                                                                                              | `undefined` |
| `loading`     | `loading`     | Set to `true` to put the component in the `loading` state, and render an indeterminate progress indicator. This does _not_ disable the interactivity of the component!                                                                                                           | `boolean`                                                                                                                                                           | `false`     |
| `readonly`    | `readonly`    | Set to `true` to disable adding and removing files, but allow interaction with any already existing file.                                                                                                                                                                        | `boolean`                                                                                                                                                           | `false`     |
| `required`    | `required`    | Set to `true` to indicate that the field is required.                                                                                                                                                                                                                            | `boolean`                                                                                                                                                           | `false`     |
| `resizeImage` | --            | Optional client-side image resize, applied before the `change` event is emitted: a selected image is downscaled and re-encoded on the user's device. Only decodable raster images are resized; all other files pass through unchanged. See the examples for details and caveats. | `{ width?: number; height?: number; fit?: "cover" \| "contain"; type?: "image/jpeg" \| "image/png"; quality?: number; rename?: (originalName: string) => string; }` | `undefined` |
| `value`       | --            | The selected file.                                                                                                                                                                                                                                                               | `FileInfo`                                                                                                                                                          | `undefined` |


## Events

| Event      | Description                                   | Type                            |
| ---------- | --------------------------------------------- | ------------------------------- |
| `change`   | Dispatched when a file is selected/deselected | `CustomEvent<FileInfo>`         |
| `interact` | Dispatched when clicking on a chip            | `CustomEvent<number \| string>` |


## Dependencies

### Used by

 - [limel-example-file-accepted-types](examples)
 - [limel-example-file-basic](examples)
 - [limel-example-file-composite](examples)
 - [limel-example-file-custom-icon](examples)
 - [limel-example-file-loading](examples)
 - [limel-example-file-menu-items](examples)
 - [limel-example-file-per-file-invalid](examples)
 - [limel-example-file-per-file-loading](examples)
 - [limel-example-file-per-file-progress](examples)
 - [limel-example-file-per-file-status](examples)
 - [limel-example-file-resize-image](examples)
 - [limel-example-file-resize-mixed](examples)
 - [limel-example-file-size-badge](examples)
 - [limel-example-file-viewer-with-picker](../file-viewer/examples)
 - [limel-whats-new-example-file-progress](../../examples/whats-new/examples)
 - [limel-whats-new-example-file-resize](../../examples/whats-new/examples)

### Depends on

- [limel-file-dropzone](../file-dropzone)
- [limel-spinner](../spinner)
- [limel-chip-set](../chip-set)
- [limel-file-input](../file-input)

### Graph
```mermaid
graph TD;
  limel-file --> limel-file-dropzone
  limel-file --> limel-spinner
  limel-file --> limel-chip-set
  limel-file --> limel-file-input
  limel-file-dropzone --> limel-icon
  limel-chip-set --> limel-helper-line
  limel-chip-set --> limel-notched-outline
  limel-chip-set --> limel-chip
  limel-chip-set --> limel-icon
  limel-chip --> limel-initials
  limel-chip --> limel-icon
  limel-chip --> limel-badge
  limel-chip --> limel-menu
  limel-chip --> limel-linear-progress
  limel-badge --> limel-tooltip
  limel-tooltip --> limel-portal
  limel-tooltip --> limel-tooltip-content
  limel-tooltip-content --> limel-hotkey
  limel-menu --> limel-spinner
  limel-menu --> limel-breadcrumbs
  limel-menu --> limel-input-field
  limel-menu --> limel-menu-list
  limel-menu --> limel-badge
  limel-menu --> limel-portal
  limel-menu --> limel-menu-surface
  limel-breadcrumbs --> limel-icon
  limel-breadcrumbs --> limel-tooltip
  limel-input-field --> limel-helper-line
  limel-input-field --> limel-icon
  limel-input-field --> limel-portal
  limel-input-field --> limel-menu-surface
  limel-input-field --> limel-list
  limel-input-field --> limel-notched-outline
  limel-example-file-accepted-types --> limel-file
  limel-example-file-basic --> limel-file
  limel-example-file-composite --> limel-file
  limel-example-file-custom-icon --> limel-file
  limel-example-file-loading --> limel-file
  limel-example-file-menu-items --> limel-file
  limel-example-file-per-file-invalid --> limel-file
  limel-example-file-per-file-loading --> limel-file
  limel-example-file-per-file-progress --> limel-file
  limel-example-file-per-file-status --> limel-file
  limel-example-file-resize-image --> limel-file
  limel-example-file-resize-mixed --> limel-file
  limel-example-file-size-badge --> limel-file
  limel-example-file-viewer-with-picker --> limel-file
  limel-whats-new-example-file-progress --> limel-file
  limel-whats-new-example-file-resize --> limel-file
  style limel-file fill:#f9f,stroke:#333,stroke-width:4px
```

----------------------------------------------

*Built with [StencilJS](https://stenciljs.com/)*
