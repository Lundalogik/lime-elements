import { Component, h, Host, Prop } from '@stencil/core';

/**
 * A cell with two links, used by the keyboard example.
 */
@Component({
    tag: 'limel-example-table-keyboard-contact',
    shadow: true,
})
export class TableKeyboardContactExample {
    @Prop()
    public value: string;

    public render() {
        return (
            <Host>
                <a href={`mailto:${this.value}`}>Email</a>
                {' · '}
                <a href="https://lime.example">Website</a>
            </Host>
        );
    }
}
