import { Component, h, Host, State } from '@stencil/core';

/**
 * Acting on a click without a link
 *
 * Not every shortcut leads to a URL. A click might open a dialog, start an
 * action, or mark something as done. Set `clickable` on such a shortcut and
 * listen for the `click` event on it.
 *
 * The shortcut looks and behaves like one with a `link`. It can also be
 * reached with the keyboard, where it is announced as a button, and pressing
 * `Enter` or `Space` on it counts as a click. Try it: click the shortcut,
 * or focus it and press a key, to mark the messages as read.
 *
 * Prefer a `link` whenever there is somewhere to go. It lets the user open
 * the destination in a new tab, which a `clickable` shortcut cannot offer.
 */
@Component({
    tag: 'limel-example-shortcut-clickable',
    shadow: true,
    styleUrl: 'shortcut-basic.scss',
})
export class ShortcutClickableExample {
    @State()
    private unread = 3;

    public render() {
        return (
            <Host>
                <limel-shortcut
                    icon="new_message"
                    label="Messages"
                    badge={this.unread}
                    clickable={true}
                    onClick={this.markAsRead}
                />
                <limel-example-controls>
                    <limel-button label="Reset" onClick={this.reset} />
                </limel-example-controls>
            </Host>
        );
    }

    private readonly markAsRead = () => {
        this.unread = 0;
    };

    private readonly reset = () => {
        this.unread = 3;
    };
}
