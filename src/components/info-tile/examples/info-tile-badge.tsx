import { Badge } from '@limetech/lime-elements';
import { Component, h } from '@stencil/core';

/**
 * Displaying a notification badge
 *
 * The component can display a badge, which could either be a `number` or
 * a `string`. To tell screen reader users what it means, set `badge` to a
 * `Badge` with a `description`. A `Badge` can also have
 * `color`, `backgroundColor` and `maxWidth`.
 * Read more about how the badge truncates or abbreviates the
 * provided label [here](#/component/limel-badge/).
 */
@Component({
    tag: 'limel-example-info-tile-badge',
    shadow: true,
    styleUrl: 'info-tile-badge.scss',
})
export class InfoTileBadgeExample {
    private NumberBadge: Badge = {
        label: 6,
        description: 'unanswered tickets',
    };
    private NumberValue: number = 23;

    private StringBadge: Badge = {
        label: '···',
        description: 'Estimate, not final',
    };
    private StringValue: string = '23,89';

    public render() {
        return [
            <limel-info-tile
                icon="doctors_bag"
                label="Active support tickets"
                value={this.NumberValue}
                badge={this.NumberBadge}
                link={{ href: '#' }}
            />,
            <limel-info-tile
                icon="water"
                label="Average weekly usage"
                value={this.StringValue}
                suffix="L"
                badge={this.StringBadge}
                link={{ href: '#' }}
            />,
        ];
    }
}
