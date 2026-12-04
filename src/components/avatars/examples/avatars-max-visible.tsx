import { Avatar, Badge } from '@limetech/lime-elements';
import { Component, h, Host, State } from '@stencil/core';

/**
 * Many avatars, and little room
 *
 * `maxVisible` sets how many avatars to show before the rest are gathered in
 * the `+X` tile. The tile opens a scrollable list with everyone who is not
 * shown. If it would hide only one avatar, that avatar is shown instead.
 *
 * Every person here has a `helperLabel` and a status. An avatar in the row
 * shows the status as a colored dot, and both texts in the tooltip. The rows
 * of the list cannot show a tooltip, so they write the `helperLabel` below the
 * name, and show the status as a badge with its description written in it.
 *
 * The component also adapts to the room that it gets. Drag the corner of the
 * container to make it narrower. When the avatars no longer fit, the last of
 * them move into the `+X` tile, even if `maxVisible` is higher, and they come
 * back when there is room again.
 */
@Component({
    tag: 'limel-example-avatars-max-visible',
    shadow: true,
    styleUrl: 'avatars-max-visible.scss',
})
export class AvatarsMaxVisibleExample {
    @State()
    private maxVisible = 8;

    private readonly statuses: Badge[] = [
        {
            description: 'Online',
            backgroundColor: 'rgb(var(--color-green-default))',
            color: 'rgb(var(--color-white))',
        },
        {
            description: 'Idle',
            backgroundColor: 'rgb(var(--color-amber-default))',
            color: 'rgb(var(--color-black))',
        },
        {
            description: 'In a meeting',
            backgroundColor: 'rgb(var(--color-red-default))',
            color: 'rgb(var(--color-white))',
        },
        {
            description: 'Offline',
            backgroundColor: 'rgb(var(--contrast-700))',
            color: 'rgb(var(--color-white))',
        },
    ];

    private readonly people = [
        ['Maja Lindqvist', 'Account manager'],
        ['Omar Haddad', 'Sales engineer'],
        ['Mikko Korhonen', 'Customer success'],
        ['Priya Raman', 'Consultant'],
        ['Mateo Fernández', 'Developer'],
        ['Hiroshi Tanaka', 'Designer'],
        ['Amara Okafor', 'Support'],
        ['Luca Moretti', 'Partner manager'],
        ['Camille Dubois', 'Product owner'],
        ['Wei Zhang', 'Data analyst'],
        ['Kwame Mensah', 'Project manager'],
        ['Zofia Nowak', 'Tester'],
    ];

    private readonly items: Avatar[] = this.people.map(
        ([name, helperLabel], index) => ({
            name,
            helperLabel,
            badge: this.statuses[index % this.statuses.length],
        })
    );

    public render() {
        return (
            <Host>
                <section>
                    <limel-avatars
                        items={this.items}
                        maxVisible={this.maxVisible}
                    />
                </section>
                <limel-example-controls>
                    <limel-slider
                        label="Max visible"
                        value={this.maxVisible}
                        unit=""
                        valuemin={1}
                        valuemax={12}
                        onChange={this.setMaxVisible}
                    />
                </limel-example-controls>
            </Host>
        );
    }

    private readonly setMaxVisible = (event: CustomEvent<number>) => {
        event.stopPropagation();
        this.maxVisible = event.detail;
    };
}
