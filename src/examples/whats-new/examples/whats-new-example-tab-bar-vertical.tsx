import { Tab } from '@limetech/lime-elements';
import { Component, h, Host, State } from '@stencil/core';

@Component({
    tag: 'limel-whats-new-example-tab-bar-vertical',
    shadow: true,
    styleUrl: 'whats-new-examples.scss',
})
export class WhatsNewTabBarVerticalExample {
    @State()
    private tabs: Tab[] = [
        { id: 1, text: 'Deals', icon: 'handshake', active: true },
        { id: 2, text: 'Tasks', icon: 'tasklist', badge: 4 },
        { id: 3, text: 'Notes', icon: 'note' },
    ];

    public render() {
        return (
            <Host>
                <limel-tab-bar
                    orientation="vertical"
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
