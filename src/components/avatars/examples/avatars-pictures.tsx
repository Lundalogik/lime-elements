import { Avatar } from '@limetech/lime-elements';
import { Component, h, Host } from '@stencil/core';

/**
 * Pictures, initials and helper labels
 *
 * An item with an `image` shows the picture. An item without one shows the
 * initials of its `name`, and so does an item whose picture fails to load.
 * Set `nameType` to `company` to read the name of a company, or to
 * `initials` when the `name` already is the letters to show. The rules are the
 * same as in `limel-initials`.
 *
 * A `helperLabel` is shown below the name in the tooltip.
 */
@Component({
    tag: 'limel-example-avatars-pictures',
    shadow: true,
})
export class AvatarsPicturesExample {
    private readonly items: Avatar[] = [
        {
            name: 'Maja Lindqvist',
            helperLabel: 'Account manager',
            image: {
                src: 'https://lundalogik.github.io/lime-elements/780af2a6-d3d1-4593-8642-f03210d09271.png',
                alt: '',
            },
        },
        {
            name: 'Omar Haddad',
            helperLabel: 'Sales engineer',
            image: {
                src: 'https://lundalogik.github.io/lime-elements/2e86c284-d190-4c41-8da2-4de50103a0cd.png',
                alt: '',
            },
        },
        {
            name: 'Mikko Korhonen',
            helperLabel: 'Customer success',
            image: {
                src: 'https://lundalogik.github.io/lime-elements/0e6f74c0-11d9-465b-aac6-44f33da3cb7c.png',
                alt: '',
            },
        },
        { name: 'Priya Raman', helperLabel: 'Consultant' },
        { name: 'Northwind Bikes AB', nameType: 'company' },
        { name: 'EB', nameType: 'initials' },
    ];

    public render() {
        return (
            <Host>
                <limel-avatars items={this.items} />
            </Host>
        );
    }
}
