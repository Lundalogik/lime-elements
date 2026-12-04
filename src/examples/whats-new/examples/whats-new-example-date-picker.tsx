import { Component, h, Host, State } from '@stencil/core';

@Component({
    tag: 'limel-whats-new-example-date-picker',
    shadow: true,
    styleUrl: 'whats-new-examples.scss',
})
export class WhatsNewDatePickerExample {
    @State()
    private value?: Date;

    public render() {
        return (
            <Host>
                <limel-date-picker
                    type="date"
                    label="Start date"
                    format="YYYY-MM-DD"
                    placeholder="Type a date…"
                    value={this.value}
                    onChange={this.handleChange}
                />
            </Host>
        );
    }

    private readonly handleChange = (event: CustomEvent<Date>) => {
        this.value = event.detail;
    };
}
