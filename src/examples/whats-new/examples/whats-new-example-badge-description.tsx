import { Component, h, Host } from '@stencil/core';

@Component({
    tag: 'limel-whats-new-example-badge-description',
    shadow: true,
    styleUrl: 'whats-new-examples.scss',
})
export class WhatsNewBadgeDescriptionExample {
    public render() {
        return (
            <Host>
                <limel-badge label={5} description="unread emails" />
                <limel-badge label={1234} description="open deals" />
                <limel-badge label="NEW" description="messages" />
            </Host>
        );
    }
}
