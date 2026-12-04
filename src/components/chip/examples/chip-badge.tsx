import { Component, h } from '@stencil/core';

/**
 * Chip with a badge
 * Chips can display a badge with a number or a short text. To tell screen
 * reader users what it means, set `badge` to a `Badge` with
 * a `description`. A `Badge` can also have `color`, `backgroundColor` and
 * `maxWidth`.
 */
@Component({
    tag: 'limel-example-chip-badge',
    shadow: true,
    styleUrl: 'chip-badge.scss',
})
export class ChipBadgeExample {
    public render() {
        return [
            <limel-chip
                text="Batman"
                icon="batman_old"
                badge={{ label: 2005, description: 'Release year' }}
            />,
            <limel-chip
                text="Batman"
                icon="batman_new"
                badge={{ label: 'NEW', description: 'Latest release' }}
            />,
        ];
    }
}
