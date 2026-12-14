
<!-- Auto Generated Below -->


## Overview

Office files

There are many different software programs that can be used to create
office files such as word processing documents, spreadsheets, and presentations.
Web browsers do not natively support these formats for direct display.

However, using the file-viewer component, you can easily display the content
of office file types. The viewer relies on a few third-party technologies
to render the file.

By default, the component uses Microsoft Office Viewer, since it supports
a wider range of file office formats. However, you can
choose other viewers which are supported by this component.

:::important
1. The file should be stored somewhere with a publicly accessible URL,
otherwise the viewer cannot render them.
1. Once the file is viewed, it might get cached for a short while on the
3rd party servers –therefor remain publicly visible–,
even if the original file deleted.
1. Files that are too large may not be rendered at all.
:::

## Dependencies

### Depends on

- [limel-file-viewer](..)
- [limel-select](../../select)

### Graph
```mermaid
graph TD;
  limel-example-file-viewer-office --> limel-file-viewer
  limel-example-file-viewer-office --> limel-select
  limel-file-viewer --> limel-email-viewer
  limel-file-viewer --> limel-icon
  limel-file-viewer --> limel-tooltip
  limel-file-viewer --> limel-menu
  limel-file-viewer --> limel-spinner
  limel-email-viewer --> limel-chip
  limel-email-viewer --> limel-collapsible-section
  limel-email-viewer --> limel-markdown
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
  limel-collapsible-section --> limel-icon
  limel-collapsible-section --> limel-icon-button
  limel-icon-button --> limel-icon
  limel-icon-button --> limel-tooltip
  limel-select --> limel-notched-outline
  limel-select --> limel-icon
  limel-select --> limel-helper-line
  limel-select --> limel-portal
  limel-select --> limel-menu-surface
  limel-select --> limel-list
  style limel-example-file-viewer-office fill:#f9f,stroke:#333,stroke-width:4px
```

----------------------------------------------

*Built with [StencilJS](https://stenciljs.com/)*
