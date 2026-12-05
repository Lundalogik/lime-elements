import { Avatar, Badge } from '@limetech/lime-elements';
import { Component, h, Host } from '@stencil/core';

/**
 * A single avatar
 *
 * The component also works for one person, for example to show who owns a
 * record. The avatar has the same tooltip, status and `helperLabel` as in a
 * group, and there is no `+X` tile.
 */
@Component({
    tag: 'limel-example-avatars-single',
    shadow: true,
})
export class AvatarsSingleExample {
    private readonly online: Badge = {
        description: 'Online',
        backgroundColor: 'rgb(var(--color-green-default))',
        color: 'rgb(var(--color-white))',
    };

    private readonly items: Avatar[] = [
        {
            name: 'Maja Lindqvist',
            helperLabel: 'Account manager',
            badge: this.online,
            image: {
                src: 'https://lundalogik.github.io/lime-elements/780af2a6-d3d1-4593-8642-f03210d09271.png',
                alt: '',
            },
        },
    ];

    public render() {
        return (
            <Host>
                <limel-avatars accessibleLabel="Owner" items={this.items} />
            </Host>
        );
    }
}
