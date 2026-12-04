import { Badge } from '@limetech/lime-elements';
import { Component, h, Host } from '@stencil/core';

/**
 * Colors
 *
 * A badge has default colors, and in most cases it should keep them. When
 * a badge has to stand out, for example to tell kinds of notifications
 * apart, use colors from Lime Elements, so that it matches the rest of
 * the interface. Always set the text color and the background color
 * together, so that the text stays readable.
 *
 * There are two ways to set the colors. Choose by where the colors are
 * decided.
 *
 * **In code, for one badge: the `color` and `backgroundColor` of a
 * `Badge`.** Use them when the colors come from the data that the badge
 * shows, or when your component decides them. A component that has a
 * `badge` property, such as `limel-chip` or `limel-shortcut`, accepts a
 * `Badge` there and applies the colors to that badge only. In
 * `limel-tab-bar` and `limel-dock`, the `badge` is a property of each `Tab`
 * and each `DockItem`.
 *
 * **In your styles, for a place: the `--badge-background-color` and
 * `--badge-text-color` CSS properties.**
 * Use them when the colors belong to a part of your layout, not to a single
 * badge. Set them once on an element, for example a section, and every badge
 * inside it gets the colors, also the ones that another component renders
 * for you. The exceptions are the components that set the colors of their
 * own badges: `limel-shortcut` has `--shortcut-badge-background-color` and
 * `--shortcut-badge-text-color`, `limel-info-tile` has
 * `--info-tile-badge-background-color` and `--info-tile-badge-text-color`,
 * and `limel-menu` has `--notification-badge-background-color` and
 * `--notification-badge-text-color`. `limel-dock` and `limel-button-group`
 * have none, so use the colors of the `Badge` there.
 *
 * If a badge gets both, the colors of the `Badge` win over the CSS
 * properties.
 *
 * :::tip
 * A badge without a `label`, the dot, is easy to overlook in its default
 * colors. When its job is to attract the user's attention to something that
 * is located elsewhere in the app, give it an eye-catching background color,
 * as the blue dot below has.
 * :::
 *
 * In the example, the two chips get the colors of their badges from the
 * `Badge` that they are given. The four badges after them get theirs from
 * the CSS properties, which are set on the section that each one is in.
 */
@Component({
    tag: 'limel-example-badge-colors',
    styleUrl: 'badge-colors.scss',
    shadow: true,
})
export class BadgeColorsExample {
    private readonly urgent: Badge = {
        label: 5,
        description: 'overdue tasks',
        backgroundColor: 'rgb(var(--color-red-default))',
        color: 'rgb(var(--color-white))',
    };

    private readonly informative: Badge = {
        label: 'NEW',
        description: 'messages',
        backgroundColor: 'rgb(var(--color-green-default))',
        color: 'rgb(var(--color-white))',
    };

    public render() {
        return (
            <Host>
                <limel-chip text="Tasks" badge={this.urgent} />
                <limel-chip text="Inbox" badge={this.informative} />
                <section>
                    <limel-badge label={5} description="unread emails" />
                </section>
                <section>
                    <limel-badge label="NEW" description="messages" />
                </section>
                <section>
                    <limel-badge label={1234} description="open deals" />
                </section>
                <section>
                    <limel-badge description="New activity" />
                </section>
            </Host>
        );
    }
}
