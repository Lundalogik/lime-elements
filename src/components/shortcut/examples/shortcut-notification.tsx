import { Badge } from '@limetech/lime-elements';
import { Component, h } from '@stencil/core';
/**
 * Displaying a notification badge
 *
 * The component can display a notification badge, which could either be
 * a `number` or a `string`. To tell screen reader users what it means, set
 * `badge` to a `Badge` with a `description`. A screen reader
 * then adds the full number and the description to the name of the shortcut,
 * "Visual Studio Code. 9951 pending updates", even though the badge shows
 * `10k`. A `Badge` can also have `color`, `backgroundColor` and `maxWidth`.
 * Read more about how the badge truncates or abbreviates the provided label
 * [here](#/component/limel-badge/).
 */
@Component({
    tag: 'limel-example-shortcut-notification',
    shadow: true,
    styleUrl: 'shortcut-notification.scss',
})
export class ShortcutNotificationExample {
    private label1: Badge = { label: 9951, description: 'pending updates' };
    private label2: Badge = { label: 'NEW', description: 'messages' };
    private label3: Badge = { description: 'New activity' };

    public render() {
        return [
            <limel-shortcut
                icon="visual_studio"
                label="Visual Studio Code"
                badge={this.label1}
            />,
            <limel-shortcut
                icon="skype_copyrighted"
                label="Skype"
                badge={this.label2}
            />,
            <limel-shortcut icon="slack" label="Slack" badge={this.label3} />,
        ];
    }
}
