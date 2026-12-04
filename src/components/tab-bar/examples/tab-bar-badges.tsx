import { Component, h, Host, State } from '@stencil/core';
import { Tab } from '@limetech/lime-elements';

/**
 * Badges on tabs
 *
 * A tab can show a badge, for example to tell how many items a tab holds.
 * A badge alone only shows a number, so a screen reader user cannot know
 * what it counts. Set `badge` to a `Badge` instead of a
 * number, and give it a `description`.
 *
 * A screen reader then reads the full number followed by the description,
 * "1234 unread messages" for the second tab, even though the badge shows
 * `1.2k`. A user who hovers the badge sees the same text in a tooltip.
 *
 * A `Badge` can also have:
 * - `color` and `backgroundColor`, to make a badge stand out, such as the
 *   one on the third tab.
 * - `maxWidth`, to let a long label grow before it is cut off, such as
 *   `Needs approval` on the last tab.
 *
 * A tab with the label `0` shows no badge, and neither does a `Badge` with
 * the label `0`.
 */
@Component({
    tag: 'limel-example-tab-bar-badges',
    shadow: true,
})
export class TabBarBadgesExample {
    @State()
    private tabs: Tab[] = [
        {
            id: 1,
            text: 'Tasks',
            icon: 'tasks',
            active: true,
            badge: { label: 5, description: 'open tasks' },
        },
        {
            id: 2,
            text: 'Inbox',
            icon: 'inbox',
            badge: { label: 1234, description: 'unread messages' },
        },
        {
            id: 3,
            text: 'Alerts',
            icon: 'bell',
            badge: {
                label: 3,
                description: 'overdue deals',
                color: 'white',
                backgroundColor: 'var(--lime-deep-red)',
            },
        },
        {
            id: 4,
            text: 'Quotes',
            icon: 'email',
            badge: {
                label: 'Needs approval',
                description: 'Waiting for a manager',
                maxWidth: '9rem',
            },
        },
    ];

    public render() {
        return (
            <Host>
                <limel-tab-bar
                    tabs={this.tabs}
                    onChangeTab={this.handleChange}
                />
            </Host>
        );
    }

    private readonly handleChange = (event: CustomEvent<Tab>) => {
        this.tabs = this.tabs.map((tab) => ({
            ...tab,
            active: tab.id === event.detail.id,
        }));
    };
}
