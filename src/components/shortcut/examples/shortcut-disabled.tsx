import { Component, h } from '@stencil/core';
/**
 * Disabled
 *
 * A disabled shortcut does not navigate, cannot be focused with the
 * keyboard, and does not pass on clicks on it. It is announced as a link
 * that is not available.
 */
@Component({
    tag: 'limel-example-shortcut-disabled',
    shadow: true,
    styleUrl: 'shortcut-basic.scss',
})
export class ShortcutDisabledExample {
    public render() {
        const link = {
            href: 'https://www.wikipedia.org/',
            title: 'Open Wikipedia in a new tab.',
            target: '_blank',
        };

        return (
            <limel-shortcut
                icon="wikipedia"
                label="Wikipedia"
                link={link}
                disabled={true}
            />
        );
    }
}
