import { Avatar, Badge } from '@limetech/lime-elements';
import { Component, h, Host } from '@stencil/core';

/**
 * Status
 *
 * Give an item a `badge` to show its status as a colored dot. The
 * `backgroundColor` is the color of the dot, and the `description` says what
 * it means. The dot has no text. The description is shown in the tooltip,
 * after the `helperLabel`, and screen readers read it together with the name.
 * In the list of the `+X` tile, the badge is shown with the description in it.
 *
 * Use colors from Lime Elements, and keep one color for one meaning, so that
 * users learn what the colors stand for.
 */
@Component({
    tag: 'limel-example-avatars-status',
    shadow: true,
})
export class AvatarsStatusExample {
    private readonly online: Badge = {
        description: 'Online',
        backgroundColor: 'rgb(var(--color-green-default))',
        color: 'rgb(var(--color-white))',
    };

    private readonly idle: Badge = {
        description: 'Idle',
        backgroundColor: 'rgb(var(--color-amber-default))',
        color: 'rgb(var(--color-black))',
    };

    private readonly busy: Badge = {
        description: 'In a meeting',
        backgroundColor: 'rgb(var(--color-red-default))',
        color: 'rgb(var(--color-white))',
    };

    private readonly offline: Badge = {
        description: 'Offline',
        backgroundColor: 'rgb(var(--contrast-700))',
        color: 'rgb(var(--color-white))',
    };

    private readonly items: Avatar[] = [
        {
            name: 'Maja Lindqvist',
            helperLabel: 'Account manager',
            badge: this.online,
        },
        { name: 'Omar Haddad', badge: this.idle },
        {
            name: 'Mikko Korhonen',
            helperLabel: 'Customer success',
            badge: this.busy,
        },
        { name: 'Priya Raman', badge: this.offline },
        { name: 'Mateo Fernández', badge: this.online },
    ];

    public render() {
        return (
            <Host>
                <limel-avatars items={this.items} />
            </Host>
        );
    }
}
