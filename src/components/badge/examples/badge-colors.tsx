import { Component, h, Host } from '@stencil/core';

/**
 * Colors
 *
 * A badge has default colors, and in most cases it should keep them. When
 * a badge has to stand out, for example to tell kinds of notifications
 * apart, use colors from Lime Elements, so that it matches the rest of
 * the interface.
 *
 * Set the colors with the `--badge-background-color` and `--badge-text-color`
 * CSS properties. Always set both, so that the text stays readable. Set them
 * once on an element, for example a section, and every badge inside it gets
 * the colors, even a badge that another component renders for you, such as
 * the ones in a tab bar.
 *
 * :::tip
 * A badge without a `label`, the dot, is easy to overlook in its default
 * colors. When its job is to attract the user's attention to something that
 * is located elsewhere in the app, give it an eye-catching background color,
 * as the blue dot below has.
 * :::
 */
@Component({
    tag: 'limel-example-badge-colors',
    styleUrl: 'badge-colors.scss',
    shadow: true,
})
export class BadgeColorsExample {
    public render() {
        return (
            <Host>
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
