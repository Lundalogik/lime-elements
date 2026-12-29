import { Component, h, Host } from '@stencil/core';
import { Column } from '@limetech/lime-elements';

interface Contact {
    id: number;
    name: string;
    email: string;
    city: string;
}

/**
 * Keyboard
 *
 * The whole table is one stop for <kbd>Tab</kbd>. Inside it, the arrow keys
 * move between rows, and from a row into its cells and the column headers.
 *
 * | Key | What it does |
 * |---|---|
 * | <kbd>↑</kbd> <kbd>↓</kbd> | The previous or next row, or the cell in it |
 * | <kbd>←</kbd> <kbd>→</kbd> | From a row into its cells, and between them |
 * | <kbd>Home</kbd> <kbd>End</kbd> | The first or last row, or the first or last cell of a row |
 * | <kbd>Page Up</kbd> <kbd>Page Down</kbd> | One screenful of rows |
 * | <kbd>Space</kbd> <kbd>Enter</kbd> | Opens the row |
 * | <kbd>Shift</kbd>+<kbd>Space</kbd> | Ticks the row |
 * | <kbd>Shift</kbd>+<kbd>↑</kbd> <kbd>↓</kbd> | Ticks a range of rows |
 *
 * A cell with one link, checkbox or button gives the focus to that control.
 * A cell with several controls gets the focus itself: press <kbd>Enter</kbd>
 * to go in, <kbd>Tab</kbd> to move between the controls and <kbd>Esc</kbd> to
 * go back.
 *
 * Which cell has the focus is decided by the table, not by your cell
 * components. A component in a cell does not have to do anything for this.
 *
 * In this example, you can try the "City" column, which has one link in each
 * cell, and the "Contact" column, which has two.
 */
@Component({
    tag: 'limel-example-table-keyboard',
    shadow: true,
})
export class TableKeyboardExample {
    private readonly contacts: Contact[] = [
        { id: 1, name: 'Ada Berg', email: 'ada@lime.example', city: 'Lund' },
        { id: 2, name: 'Bo Ek', email: 'bo@lime.example', city: 'Malmö' },
        { id: 3, name: 'Cy Dahl', email: 'cy@lime.example', city: 'Umeå' },
    ];

    private readonly columns: Array<Column<Contact>> = [
        { field: 'name', title: 'Name' },
        {
            field: 'city',
            title: 'City',
            component: {
                name: 'a',
                propsFactory: (contact: Contact) => ({
                    href: `https://maps.example/${contact.city}`,
                    textContent: contact.city,
                }),
            },
        },
        {
            field: 'email',
            title: 'Contact',
            component: { name: 'limel-example-table-keyboard-contact' },
        },
    ];

    public render() {
        return (
            <Host>
                <limel-table-next
                    data={this.contacts}
                    columns={this.columns}
                    selectable={true}
                />
            </Host>
        );
    }
}
