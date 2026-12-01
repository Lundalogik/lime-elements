
<!-- Auto Generated Below -->


## Overview

A good design is self-explanatory! However, sometimes concepts are
too complex to understand, no matter how well-designed a user interface is.
In such cases, contextual help can be a great way to provide users with
help precisely where and when users need it.

In app interface design, providing contextual help emerges as a viable practice
for enhancing user experience and usability.
Contextual help serves as a quick-to-access guiding,
empowering users to more easily understand and navigate through
the intricacies of an application.

Using this component designers empower users to grasp the functionality
of an app more effortlessly, minimizes the learning curve,
transforming complex features into accessible opportunities for exploration.

When the help opens, its popup is a dialog that takes the focus, so that
a screen reader announces it. Esc, or a click outside, closes it and
gives the focus back to the trigger.

## Properties

| Property          | Attribute          | Description                                                                                                                                                                                                                                                                       | Type                                                                                                                                                                 | Default       |
| ----------------- | ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| `accessibleLabel` | `accessible-label` | {@inheritdoc Help.accessibleLabel}                                                                                                                                                                                                                                                | `string`                                                                                                                                                             | `undefined`   |
| `language`        | `language`         | Defines the language for translations. Will translate the translatable strings on the component, for example the name of the trigger that `accessibleLabel` is a part of. Defaults to the `defaultLanguage` of `limel-config`, then to the language of the page, then to English. | `"da" \| "de" \| "en" \| "fi" \| "fr" \| "nb" \| "nl" \| "no" \| "sv"`                                                                                               | `undefined`   |
| `openDirection`   | `open-direction`   | {@inheritdoc Help.openDirection}                                                                                                                                                                                                                                                  | `"bottom" \| "bottom-end" \| "bottom-start" \| "left" \| "left-end" \| "left-start" \| "right" \| "right-end" \| "right-start" \| "top" \| "top-end" \| "top-start"` | `'top-start'` |
| `readMoreLink`    | --                 | {@inheritdoc Help.readMoreLink}                                                                                                                                                                                                                                                   | `Link`                                                                                                                                                               | `undefined`   |
| `trigger`         | `trigger`          | {@inheritdoc Help.trigger}                                                                                                                                                                                                                                                        | `string`                                                                                                                                                             | `'?'`         |
| `value`           | `value`            | {@inheritdoc Help.value}                                                                                                                                                                                                                                                          | `string`                                                                                                                                                             | `undefined`   |


## Dependencies

### Used by

 - [limel-example-help-accessible-label](examples)
 - [limel-example-help-basic](examples)
 - [limel-example-open-direction](examples)
 - [limel-example-placement](examples)
 - [limel-example-read-more](examples)
 - [limel-form-header](../form-header)

### Depends on

- [limel-popover](../popover)
- [limel-help-content](.)

### Graph
```mermaid
graph TD;
  limel-help --> limel-popover
  limel-help --> limel-help-content
  limel-popover --> limel-portal
  limel-popover --> limel-popover-surface
  limel-help-content --> limel-markdown
  limel-example-help-accessible-label --> limel-help
  limel-example-help-basic --> limel-help
  limel-example-open-direction --> limel-help
  limel-example-placement --> limel-help
  limel-example-read-more --> limel-help
  limel-form-header --> limel-help
  style limel-help fill:#f9f,stroke:#333,stroke-width:4px
```

----------------------------------------------

*Built with [StencilJS](https://stenciljs.com/)*
