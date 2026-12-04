import { Badge } from '@limetech/lime-elements';
import { Component, h, Host } from '@stencil/core';

const urgent: Badge = {
    label: 5,
    description: 'overdue tasks',
    backgroundColor: 'rgb(var(--color-red-default))',
    color: 'rgb(var(--color-white))',
};

const informative: Badge = {
    label: 'NEW',
    description: 'messages',
    backgroundColor: 'rgb(var(--color-green-default))',
    color: 'rgb(var(--color-white))',
};

@Component({
    tag: 'limel-whats-new-example-badge-colors',
    shadow: true,
    styleUrl: 'whats-new-examples.scss',
})
export class WhatsNewBadgeColorsExample {
    public render() {
        return (
            <Host>
                <limel-chip text="Tasks" badge={urgent} />
                <limel-chip text="Inbox" badge={informative} />
            </Host>
        );
    }
}
