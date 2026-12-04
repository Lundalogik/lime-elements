import { Tab, TabReorderEvent } from '@limetech/lime-elements';
import { Component, h, Host, State } from '@stencil/core';

@Component({
    tag: 'limel-whats-new-example-tab-bar-reorder',
    shadow: true,
    styleUrl: 'whats-new-examples.scss',
})
export class WhatsNewTabBarReorderExample {
    @State()
    private tabs: Tab[] = [
        { id: 1, text: 'Won', active: true },
        { id: 2, text: 'Lost' },
    ];

    public render() {
        return (
            <Host>
                <limel-tab-bar
                    allowTabReorder={true}
                    tabs={this.tabs}
                    onChangeTab={this.handleChange}
                    onReorderTab={this.handleReorder}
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

    private readonly handleReorder = (event: CustomEvent<TabReorderEvent>) => {
        const { fromIndex, toIndex } = event.detail;
        const tabs = [...this.tabs];
        tabs.splice(toIndex, 0, ...tabs.splice(fromIndex, 1));
        this.tabs = tabs;
    };
}
