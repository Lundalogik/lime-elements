import { Component, h, Host } from '@stencil/core';

/**
 * Help that says what it is about
 *
 * A screen reader user who moves from one help button to the next
 * hears only "Help" for each of them, unless the help says what it is about.
 * Set `accessibleLabel` to what the help is about, for example the label of
 * the field that the help is next to. The trigger is then named
 * "Help about" followed by this text, and so is the popup that opens.
 *
 * :::note
 * The help in a `limel-form` gets the title of its field, section or list
 * as its `accessibleLabel`, so the form does this for you.
 * :::
 */
@Component({
    tag: 'limel-example-help-accessible-label',
    shadow: true,
    styleUrl: 'help-accessible-label.scss',
})
export class HelpAccessibleLabelExample {
    public render() {
        return (
            <Host>
                <limel-input-field label="Delivery address" />
                <limel-help
                    accessibleLabel="Delivery address"
                    value="The address where **the goods** are delivered. It can be different from the invoice address."
                />
            </Host>
        );
    }
}
