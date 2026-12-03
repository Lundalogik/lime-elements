import { Badge } from '@limetech/lime-elements';
import { Component, h, Host } from '@stencil/core';

/**
 * Maximum width
 *
 * A badge is at most `2.75rem` wide, and a label that does not fit is
 * truncated. Keep labels short, and if a badge needs more room, set a
 * maximum width. Use a CSS length, such as `5rem`.
 *
 * There are two ways to set it, as for the colors.
 *
 * **In code, for one badge: the `maxWidth` of a `Badge`.** A component that
 * has a `badge` property, such as `limel-chip` or `limel-shortcut`, accepts
 * a `Badge` there and limits the width of that badge only. In
 * `limel-tab-bar` and `limel-dock`, the `badge` is a property of each `Tab`
 * and each `DockItem`.
 *
 * **In your styles, for a place: the `--badge-max-width` CSS property.**
 * Set it once on an element, and every badge inside it gets the maximum
 * width, also the ones that another component renders for you.
 *
 * If a badge gets both, the `maxWidth` of the `Badge` wins over the CSS
 * property.
 *
 * In the example, the first chip and the first badge keep the default width,
 * so their labels are truncated. The second chip gets a wider badge from its
 * `Badge`, and the second badge from the CSS property of its section.
 */
@Component({
    tag: 'limel-example-badge-max-width',
    styleUrl: 'badge-max-width.scss',
    shadow: true,
})
export class BadgeMaxWidthExample {
    private readonly narrow: Badge = {
        label: 'Urgent',
        description: 'tasks',
    };

    private readonly wide: Badge = {
        label: 'Urgent',
        description: 'tasks',
        maxWidth: '5rem',
    };

    public render() {
        return (
            <Host>
                <limel-chip text="Tasks" badge={this.narrow} />
                <limel-chip text="Tasks" badge={this.wide} />
                <section>
                    <limel-badge label="Urgent" description="tasks" />
                </section>
                <section>
                    <limel-badge label="Urgent" description="tasks" />
                </section>
            </Host>
        );
    }
}
