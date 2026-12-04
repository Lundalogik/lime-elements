
<!-- Auto Generated Below -->


## Properties

| Property                   | Attribute                    | Description                                                                                                                                                                                                                                           | Type                                                                   | Default     |
| -------------------------- | ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | ----------- |
| `disabled`                 | `disabled`                   | Disables the slider when `true`, and visually shows that the field is editable but disabled. This tells the users that if certain requirements are met, the slider may become interactable.                                                           | `boolean`                                                              | `false`     |
| `displaysPercentageColors` | `displays-percentage-colors` | Set to `true` to display percentage-based colors on the slider. The colors change in intervals of 10% as the value changes, creating a color spectrum from red (low) → orange → yellow → green → teal (high).                                         | `boolean`                                                              | `false`     |
| `factor`                   | `factor`                     | Default value: 1. The factor that the properties `value`, `valuemax`, `valuemin`, and `step` are multiplied by. On `change` divides the value by the factor, so the original format stays the same.                                                   | `number`                                                               | `1`         |
| `helperText`               | `helper-text`                | Optional helper text to display below the slider                                                                                                                                                                                                      | `string`                                                               | `undefined` |
| `invalid`                  | `invalid`                    | Set to `true` to indicate that the current value of the slider is invalid.                                                                                                                                                                            | `boolean`                                                              | `false`     |
| `label`                    | `label`                      | Label to display next to the input                                                                                                                                                                                                                    | `string`                                                               | `undefined` |
| `language`                 | `language`                   | Defines the language for translations of the accessible labels.  Defaults to the `defaultLanguage` of `limel-config`, then to the language of the page, then to English.                                                                              | `"da" \| "de" \| "en" \| "fi" \| "fr" \| "nb" \| "nl" \| "no" \| "sv"` | `undefined` |
| `readonly`                 | `readonly`                   | Set to `true` to make the slider read-only. Use `readonly` when the slider is only there to present the data it holds, and will not become possible for the current user to edit. It is then drawn without any sign that it could be interacted with. | `boolean`                                                              | `false`     |
| `required`                 | `required`                   | Set to `true` to indicate that the slider is required. A required slider does not offer the clear button, since a required value cannot be unset. It can still be initialized unset (with a non-finite `value`) to prompt the user to make a choice.  | `boolean`                                                              | `false`     |
| `step`                     | `step`                       | The stepping interval to use when adjusting the value                                                                                                                                                                                                 | `number`                                                               | `undefined` |
| `unit`                     | `unit`                       | Unit to display next to the value                                                                                                                                                                                                                     | `string`                                                               | `''`        |
| `value`                    | `value`                      | The value of the input. Set it to `null` to leave the slider unset, which is also what the `change` event emits once the value is cleared. Any other value that is not a finite number — `undefined`, or `NaN` — unsets the slider too.               | `number`                                                               | `undefined` |
| `valuemax`                 | `valuemax`                   | The maximum value allowed                                                                                                                                                                                                                             | `number`                                                               | `100`       |
| `valuemin`                 | `valuemin`                   | The minimum value allowed                                                                                                                                                                                                                             | `number`                                                               | `0`         |


## Events

| Event    | Description                                                                                                                                                                    | Type                  |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------- |
| `change` | Emitted when the value has been changed. Emits `null` when the value has been cleared and the slider becomes unset, so handlers must account for a value that is not a number. | `CustomEvent<number>` |


## Dependencies

### Used by

 - [limel-example-avatars-max-visible](../avatars/examples)
 - [limel-example-avatars-styling](../avatars/examples)
 - [limel-example-card-nested-component](../card/examples)
 - [limel-example-chip-progress](../chip/examples)
 - [limel-example-chip-set-progress](../chip-set/examples)
 - [limel-example-collapsible-section-with-slider](../collapsible-section/examples)
 - [limel-example-file-per-file-progress](../file/examples)
 - [limel-example-file-per-file-status](../file/examples)
 - [limel-example-file-resize-image](../file/examples)
 - [limel-example-slider-basic](examples)
 - [limel-example-slider-composite](examples)
 - [limel-example-slider-multiplier](examples)
 - [limel-example-slider-multiplier-percentage-colors](examples)
 - [limel-example-slider-unit](examples)
 - [limel-example-slider-unset](examples)
 - [limel-whats-new-example-slider](../../examples/whats-new/examples)

### Depends on

- [limel-helper-line](../helper-line)
- [limel-tooltip](../tooltip)
- [limel-notched-outline](../notched-outline)

### Graph
```mermaid
graph TD;
  limel-slider --> limel-helper-line
  limel-slider --> limel-tooltip
  limel-slider --> limel-notched-outline
  limel-tooltip --> limel-portal
  limel-tooltip --> limel-tooltip-content
  limel-tooltip-content --> limel-hotkey
  limel-example-avatars-max-visible --> limel-slider
  limel-example-avatars-styling --> limel-slider
  limel-example-card-nested-component --> limel-slider
  limel-example-chip-progress --> limel-slider
  limel-example-chip-set-progress --> limel-slider
  limel-example-collapsible-section-with-slider --> limel-slider
  limel-example-file-per-file-progress --> limel-slider
  limel-example-file-per-file-status --> limel-slider
  limel-example-file-resize-image --> limel-slider
  limel-example-slider-basic --> limel-slider
  limel-example-slider-composite --> limel-slider
  limel-example-slider-multiplier --> limel-slider
  limel-example-slider-multiplier-percentage-colors --> limel-slider
  limel-example-slider-unit --> limel-slider
  limel-example-slider-unset --> limel-slider
  limel-whats-new-example-slider --> limel-slider
  style limel-slider fill:#f9f,stroke:#333,stroke-width:4px
```

----------------------------------------------

*Built with [StencilJS](https://stenciljs.com/)*
