import { Avatar } from '@limetech/lime-elements';
import { Component, h, Host } from '@stencil/core';

/**
 * Basic example
 *
 * Give the component a list of items, each with a `name`. Without pictures,
 * the avatars show the initials of the names. Hover an avatar, or move the
 * focus to it with the <kbd>Tab</kbd> key, to see its name in a tooltip. The
 * avatars around it move aside to make room, so the component never changes
 * its width, and its width only depends on the number of avatars that are
 * shown.
 *
 * Set `accessibleLabel` to say what the group of avatars is, for example "Who
 * else is here". A screen reader reads it when the focus moves into the
 * group, so that users know what the names have in common.
 *
 * The component shows at most five avatars by default. Everyone else is
 * gathered in the `+X` tile, which opens a list of their names.
 */
@Component({
    tag: 'limel-example-avatars-basic',
    shadow: true,
})
export class AvatarsBasicExample {
    private readonly items: Avatar[] = [
        { name: 'Maja Lindqvist' },
        { name: 'Omar Haddad' },
        { name: 'Mikko Korhonen' },
        { name: 'Priya Raman' },
        { name: 'Mateo Fernández' },
        { name: 'Hiroshi Tanaka' },
        { name: 'Amara Okafor' },
        { name: 'Luca Moretti' },
    ];

    public render() {
        return (
            <Host>
                <limel-avatars
                    accessibleLabel="Who else is here"
                    items={this.items}
                />
            </Host>
        );
    }
}
