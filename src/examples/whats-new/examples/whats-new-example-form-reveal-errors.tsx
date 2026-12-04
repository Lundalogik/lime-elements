import { FormSchema } from '@limetech/lime-elements';
import { Component, h, Host, State } from '@stencil/core';

const schema: FormSchema = {
    type: 'object',
    required: ['name', 'email'],
    properties: {
        name: { type: 'string', title: 'Name', minLength: 1 },
        email: { type: 'string', title: 'Email', minLength: 1 },
    },
};

@Component({
    tag: 'limel-whats-new-example-form-reveal-errors',
    shadow: true,
    styleUrl: 'whats-new-examples.scss',
})
export class WhatsNewFormRevealErrorsExample {
    @State()
    private value: object = {};

    @State()
    private revealErrors = false;

    public render() {
        return (
            <Host>
                <limel-form
                    schema={schema}
                    value={this.value}
                    revealErrors={this.revealErrors}
                    onChange={this.handleChange}
                />
                <limel-button
                    label="Save"
                    primary={true}
                    onClick={this.handleSave}
                />
            </Host>
        );
    }

    private readonly handleChange = (event: CustomEvent<object>) => {
        this.value = event.detail;
    };

    private readonly handleSave = () => {
        this.revealErrors = true;
    };
}
