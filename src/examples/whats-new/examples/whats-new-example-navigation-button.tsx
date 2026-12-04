import { Component, h, Host } from '@stencil/core';

@Component({
    tag: 'limel-whats-new-example-navigation-button',
    shadow: true,
    styleUrl: 'whats-new-examples.scss',
})
export class WhatsNewNavigationButtonExample {
    public render() {
        return (
            <Host>
                <limel-navigation-button type="back" />
                <limel-navigation-button type="close" />
                <limel-navigation-button type="expand" />
                <limel-navigation-button type="shrink" />
                <limel-navigation-button type="minimize" />
                <limel-navigation-button type="maximize" />
                <limel-navigation-button type="float" />
                <limel-navigation-button type="newTab" />
            </Host>
        );
    }
}
