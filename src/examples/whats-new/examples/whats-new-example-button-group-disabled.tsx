import { Button } from '@limetech/lime-elements';
import { Component, h, Host, State } from '@stencil/core';

@Component({
    tag: 'limel-whats-new-example-button-group-disabled',
    shadow: true,
    styleUrl: 'whats-new-examples.scss',
})
export class WhatsNewButtonGroupDisabledExample {
    @State()
    private buttons: Button[] = [
        { id: '1', title: 'Day', selected: true },
        { id: '2', title: 'Week', disabled: true },
        { id: '3', title: 'Month' },
    ];

    public render() {
        return (
            <Host>
                <limel-button-group
                    value={this.buttons}
                    onChange={this.handleChange}
                />
            </Host>
        );
    }

    private readonly handleChange = (event: CustomEvent<Button>) => {
        this.buttons = this.buttons.map((button) => ({
            ...button,
            selected: button.id === event.detail.id,
        }));
    };
}
