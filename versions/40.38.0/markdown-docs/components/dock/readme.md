
<!-- Auto Generated Below -->


## Properties

| Property           | Attribute            | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Type                                                                   | Default     |
| ------------------ | -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | ----------- |
| `accessibleLabel`  | `accessible-label`   | A label used to describe the purpose of the navigation element to users of assistive technologies, like screen readers. Especially useful when there are multiple navigation elements in the user interface. Example value: "Primary navigation"                                                                                                                                                                                                                                                                                                                                                                                         | `string`                                                               | `undefined` |
| `allowResize`      | `allow-resize`       | Set to `false` if you do not want to allow end-users to exapnd or shrink the Dock. This will hide the expand/shrink button, and the only things that defines the layout will be the `expanded` property, and the `mobileBreakPoint`.                                                                                                                                                                                                                                                                                                                                                                                                     | `boolean`                                                              | `true`      |
| `dockFooterItems`  | --                   | Items that are placed at the bottom of the dock. (Or at the end in mobile layout.)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | `DockItem[]`                                                           | `[]`        |
| `dockItems`        | --                   | Items that are placed in the dock.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | `DockItem[]`                                                           | `[]`        |
| `expanded`         | `expanded`           | Defines whether the labels of the dock items are shown, when the component loads. - `true`: shows both icons and labels of the dock items. In the vertical layout, the labels are placed beside the icons. In the horizontal mobile layout, they are placed below the icons, in small text that is truncated when there is not enough space. - `false`: only shows icons of the dock items, and displays their labels as tooltips.  In the horizontal mobile layout, there is no room for the button that expands and shrinks the dock, so end-users cannot change this there. Set `expanded` yourself, for example from a user setting. | `boolean`                                                              | `false`     |
| `language`         | `language`           | The language used for the label of the button that expands and shrinks the dock. The labels of the dock items are always the ones you give them.  Defaults to the `defaultLanguage` of `limel-config`, then to the language of the page, then to English.                                                                                                                                                                                                                                                                                                                                                                                | `"da" \| "de" \| "en" \| "fi" \| "fr" \| "nb" \| "nl" \| "no" \| "sv"` | `undefined` |
| `mobileBreakPoint` | `mobile-break-point` | Defines the breakpoint in pixles, at which the component will be rendered in a hoizontal layout. Default breakpoint is `700` pixels, which means when the screen size is smaller than `700px`, the component will automatically switch to a horizontal layout.                                                                                                                                                                                                                                                                                                                                                                           | `number`                                                               | `700`       |


## Events

| Event          | Description                                             | Type                    |
| -------------- | ------------------------------------------------------- | ----------------------- |
| `close`        | Fired when the popover is closed.                       | `CustomEvent<void>`     |
| `dockExpanded` | Fired when a Dock is expanded or collapsed.             | `CustomEvent<boolean>`  |
| `itemSelected` | Fired when a dock item has been selected from the dock. | `CustomEvent<DockItem>` |
| `menuOpen`     | Fired when a dock menu is opened.                       | `CustomEvent<DockItem>` |


## Dependencies

### Used by

 - [limel-example-dock-basic](examples)
 - [limel-example-dock-colors-css](examples)
 - [limel-example-dock-custom-component](examples)
 - [limel-example-dock-expanded](examples)
 - [limel-example-dock-mobile](examples)
 - [limel-example-dock-notification](examples)

### Depends on

- [limel-dock-button](dock-button)
- [limel-icon](../icon)

### Graph
```mermaid
graph TD;
  limel-dock --> limel-dock-button
  limel-dock --> limel-icon
  limel-dock-button --> limel-badge
  limel-dock-button --> limel-popover
  limel-dock-button --> limel-icon
  limel-dock-button --> limel-tooltip
  limel-badge --> limel-tooltip
  limel-tooltip --> limel-portal
  limel-tooltip --> limel-tooltip-content
  limel-tooltip-content --> limel-hotkey
  limel-popover --> limel-portal
  limel-popover --> limel-popover-surface
  limel-example-dock-basic --> limel-dock
  limel-example-dock-colors-css --> limel-dock
  limel-example-dock-custom-component --> limel-dock
  limel-example-dock-expanded --> limel-dock
  limel-example-dock-mobile --> limel-dock
  limel-example-dock-notification --> limel-dock
  style limel-dock fill:#f9f,stroke:#333,stroke-width:4px
```

----------------------------------------------

*Built with [StencilJS](https://stenciljs.com/)*
