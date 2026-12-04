import { Avatar } from '@limetech/lime-elements';
import { Component, h, Host, State } from '@stencil/core';

const MAX_VISIBLE = 4;

/**
 * Bring the selected avatar into the row
 *
 * The component never reorders the avatars. It shows them in the order of
 * `items`, and tells you which one was picked in the `change` event. When
 * someone picks an avatar from the list of the `+X` tile, the pick ends up
 * hidden again, and the user cannot see who is selected without opening the
 * list. The `+X` tile is marked with the selected color, but it cannot show
 * the face.
 *
 * The consumer owns the order, so it is the consumer who decides what
 * should happen. The component cannot tell how many avatars fit, so this
 * example moves the picked avatar to the first place, which is in the row
 * however narrow it gets. The others keep their order. Turn the switch off
 * to compare: the pick stays hidden behind the `+X` tile.
 */
@Component({
    tag: 'limel-example-avatars-reorder',
    shadow: true,
    styleUrl: 'avatars-reorder.scss',
})
export class AvatarsReorderExample {
    @State()
    private bringIntoRow = true;

    @State()
    private selectedName = 'Omar Haddad';

    @State()
    private people: Avatar[] = [
        { name: 'Maja Lindqvist', helperLabel: 'Account manager' },
        { name: 'Omar Haddad', helperLabel: 'Sales engineer' },
        { name: 'Mikko Korhonen', helperLabel: 'Customer success' },
        { name: 'Priya Raman', helperLabel: 'Consultant' },
        { name: 'Mateo Fernández', helperLabel: 'Developer' },
        { name: 'Hiroshi Tanaka', helperLabel: 'Designer' },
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
                    maxVisible={MAX_VISIBLE}
                    onChange={this.handleChange}
                />
                <limel-example-value
                    label="Selected"
                    value={this.selectedName}
                />
                <limel-example-controls>
                    <limel-switch
                        label="Bring the picked avatar into the row"
                        value={this.bringIntoRow}
                        onChange={this.setBringIntoRow}
                    />
                </limel-example-controls>
            </Host>
        );
    }

    private readonly handleChange = (event: CustomEvent<Avatar>) => {
        event.stopPropagation();
        const picked = event.detail;
        this.selectedName = picked.name;

        if (this.bringIntoRow) {
            this.people = moveToFront(this.people, picked.name);
        }
    };

    private readonly setBringIntoRow = (event: CustomEvent<boolean>) => {
        event.stopPropagation();
        this.bringIntoRow = event.detail;
    };
}

function moveToFront(people: Avatar[], name: string) {
    const picked = people.find((person) => person.name === name);

    return [picked, ...people.filter((person) => person !== picked)];
}
