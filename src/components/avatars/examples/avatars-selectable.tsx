import { Avatar } from '@limetech/lime-elements';
import { Component, h, Host, State } from '@stencil/core';

/**
 * Selectable
 *
 * Set `type` to `selectable` to let users pick an avatar, in the row as well
 * as in the list of the `+X` tile. The component emits `change` with the
 * avatar that was picked. It does not keep track of the selection. Set
 * `selected` on the avatar that the consumer says is selected, like you do
 * with `limel-list`.
 *
 * The avatars in the row become buttons that can be reached with the
 * <kbd>Tab</kbd> key. Use the arrow keys, <kbd>Home</kbd> and <kbd>End</kbd>
 * to move between them, and <kbd>Enter</kbd> or <kbd>Space</kbd> to select.
 * Set `disabled` on an avatar that cannot be picked.
 */
@Component({
    tag: 'limel-example-avatars-selectable',
    shadow: true,
    styleUrl: 'avatars-selectable.scss',
})
export class AvatarsSelectableExample {
    @State()
    private selectedName = 'Omar Haddad';

    private readonly people: Avatar[] = [
        { name: 'Maja Lindqvist', helperLabel: 'Account manager' },
        { name: 'Omar Haddad', helperLabel: 'Sales engineer' },
        { name: 'Mikko Korhonen', helperLabel: 'Customer success' },
        { name: 'Priya Raman', helperLabel: 'Consultant' },
        { name: 'Mateo Fernández', helperLabel: 'Developer' },
        { name: 'Hiroshi Tanaka', helperLabel: 'Designer', disabled: true },
        { name: 'Amara Okafor', helperLabel: 'Support' },
        { name: 'Luca Moretti', helperLabel: 'Partner manager' },
    ];

    public render() {
        const items = this.people.map((person) => ({
            ...person,
            selected: person.name === this.selectedName,
        }));

        return (
            <Host>
                <limel-avatars
                    type="selectable"
                    accessibleLabel="Team"
                    items={items}
                    maxVisible={5}
                    onChange={this.handleChange}
                />
                <limel-example-value
                    label="Selected"
                    value={this.selectedName}
                />
            </Host>
        );
    }

    private readonly handleChange = (event: CustomEvent<Avatar>) => {
        event.stopPropagation();
        this.selectedName = event.detail.name;
    };
}
