import { Component, h, Host } from '@stencil/core';

/**
 * Badge that says what it counts
 *
 * A badge on its own only shows a number or a short text, so a screen reader
 * user cannot know what it counts. Set `description` to say it, for example
 * "unread emails". A screen reader then reads the full number followed by the
 * description, "1234 unread emails" for the third badge, even though the badge
 * shows `1.2k`. Users who hover the badge see the same text in a tooltip.
 *
 * A badge that is only a dot can be described too, for example
 * "New activity".
 */
@Component({
    tag: 'limel-example-badge-description',
    styleUrl: 'badge-description.scss',
    shadow: true,
})
export class BadgeDescriptionExample {
    public render() {
        return (
            <Host>
                <limel-badge label={5} description="unread emails" />
                <limel-badge label={120} description="notifications" />
                <limel-badge label={1234} description="unread emails" />
                <limel-badge label="NEW" description="messages" />
                <limel-badge description="New activity" />
            </Host>
        );
    }
}
