
<!-- Auto Generated Below -->


## Overview

Avatars show a group of people in a row, as small pictures that overlap.
Use them to tell users who is involved in something, for example the
participants of a meeting, or the colleagues who work on a deal.

Each person has a name, and optionally a picture, a helper label and a
status. Hovering an avatar, or moving the focus to it, shows its details.
When there are more people than there is room for, the rest are gathered
in a `+X` tile.

## Properties

| Property          | Attribute          | Description                                                                                                                                                                                                                                               | Type                                                                   | Default     |
| ----------------- | ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | ----------- |
| `accessibleLabel` | `accessible-label` | The name of the group of avatars, which a screen reader announces when the focus moves into it, for example "Team members working on this project". Without one, a screen reader reads the names of the avatars without saying what they have in common.  | `string`                                                               | `undefined` |
| `items`           | --                 | The avatars to show, in the order that they are shown.                                                                                                                                                                                                    | `Avatar[]`                                                             | `[]`        |
| `language`        | `language`         | Defines the language for translations. Will translate the texts that the component writes itself, such as the name of the `+X` tile.  Defaults to the `defaultLanguage` of `limel-config`, then to the language of the page, then to English.             | `"da" \| "de" \| "en" \| "fi" \| "fr" \| "nb" \| "nl" \| "no" \| "sv"` | `undefined` |
| `maxVisible`      | `max-visible`      | The most avatars to show before the rest are gathered in a `+X` tile. If only one avatar would be left out, it is shown instead of `+1`.  The component shows fewer avatars than this when it does not have room for them.                                | `number`                                                               | `5`         |
| `type`            | `type`             | The type of the component. Omit it to get regular avatars that only show their details. Available types are: `selectable`: the avatars can be selected, in the row as well as in the list of the `+X` tile. Move between the avatars with the arrow keys. | `"selectable"`                                                         | `undefined` |


## Events

| Event    | Description                                                                                                                                                                                                                                                                          | Type                  |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------- |
| `change` | Fired when an avatar is selected, in the row or in the list of the `+X` tile. Only fired if `type` is set to `selectable`.  The event carries the avatar exactly as it is in `items`, so its `selected` is the value from before the pick. Update `items` to show the new selection. | `CustomEvent<Avatar>` |


## Dependencies

### Used by

 - [limel-example-avatars-basic](examples)
 - [limel-example-avatars-max-visible](examples)
 - [limel-example-avatars-pictures](examples)
 - [limel-example-avatars-reorder](examples)
 - [limel-example-avatars-selectable](examples)
 - [limel-example-avatars-single](examples)
 - [limel-example-avatars-status](examples)
 - [limel-example-avatars-styling](examples)

### Depends on

- [limel-badge](../badge)
- [limel-tooltip](../tooltip)
- [limel-initials](../initials)
- [limel-popover](../popover)
- [limel-list](../list)

### Graph
```mermaid
graph TD;
  limel-avatars --> limel-badge
  limel-avatars --> limel-tooltip
  limel-avatars --> limel-initials
  limel-avatars --> limel-popover
  limel-avatars --> limel-list
  limel-badge --> limel-tooltip
  limel-tooltip --> limel-portal
  limel-tooltip --> limel-tooltip-content
  limel-tooltip-content --> limel-hotkey
  limel-popover --> limel-portal
  limel-popover --> limel-popover-surface
  limel-example-avatars-basic --> limel-avatars
  limel-example-avatars-max-visible --> limel-avatars
  limel-example-avatars-pictures --> limel-avatars
  limel-example-avatars-reorder --> limel-avatars
  limel-example-avatars-selectable --> limel-avatars
  limel-example-avatars-single --> limel-avatars
  limel-example-avatars-status --> limel-avatars
  limel-example-avatars-styling --> limel-avatars
  style limel-avatars fill:#f9f,stroke:#333,stroke-width:4px
```

----------------------------------------------

*Built with [StencilJS](https://stenciljs.com/)*
