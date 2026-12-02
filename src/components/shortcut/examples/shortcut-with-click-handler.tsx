import { Component, h } from '@stencil/core';
/**
 * Example with click handler
 *
 * An application that has its own router can handle the navigation itself,
 * to avoid reloading the whole page. To do that, still supply an `href`
 * for the `link`. Without one, the shortcut cannot be focused with the
 * keyboard and does not look clickable.
 *
 * In the click handler, let the browser do its work when the user holds
 * down a modifier key (`Ctrl`, `Shift`, `Alt` or `Cmd`) while clicking,
 * for example to open the link in a new tab. Otherwise, call
 * `preventDefault()` on the event, and navigate with the router.
 *
 * A disabled shortcut does not pass on clicks, so the handler does not
 * need to check for that.
 *
 * If the click does not lead anywhere, such as when it opens a dialog,
 * use `clickable` instead of a placeholder `href`. See the clickable
 * example.
 */
@Component({
    tag: 'limel-example-shortcut-with-click-handler',
    shadow: true,
    styleUrl: 'shortcut-basic.scss',
})
export class ShortcutWithClickHandlerExample {
    public render() {
        const link = {
            href: '#/component/limel-table',
            title: 'Open the documentation for limel-table',
        };

        return (
            <limel-shortcut
                icon="pivot_table"
                label="limel-table"
                onClick={this.handleClick}
                link={link}
            />
        );
    }

    private handleClick = (event: PointerEvent) => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
            return;
        }

        event.preventDefault();
        alert(
            "No modifier key pressed. Link should open in current window, but we might want to handle the navigation with our application's router, to avoid reloading the whole application (if we're in a single page app, like Lime CRM Web Client).\n\nTry holding down a modifier key, like Shift, while clicking."
        );
    };
}
