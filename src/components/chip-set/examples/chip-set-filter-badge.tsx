import { Chip, LimelChipSetCustomEvent } from '@limetech/lime-elements';
import { Component, h, State } from '@stencil/core';
const CHIP_SELECET_ALL_ID = 1;

/**
 * Filter chip set with badge.
 * The badge can be used to visulize the number of results using each filter.
 *
 * Set `badge` to a `Badge` with a `description`, so that
 * screen reader users also hear what the number counts, for example
 * "5 results". A chip with the label `0` shows no badge.
 */
@Component({
    tag: 'limel-example-chip-set-filter-badge',
    shadow: true,
})
export class ChipSetFilterBadgeExample {
    @State()
    private chips: Chip[] = [
        {
            id: 1,
            text: 'All',
        },
        {
            id: 2,
            text: 'Lime',
            badge: { label: 5, description: 'results' },
        },
        {
            id: 3,
            text: 'Apple',
            selected: true,
            badge: { label: 0, description: 'results' },
        },
        {
            id: 4,
            text: 'Banana',
            badge: { label: 1, description: 'results' },
        },
    ];

    @State()
    private disabled: boolean = false;

    constructor() {
        this.setAllBadgeValue();
    }

    public render() {
        return [
            <limel-chip-set
                label="Include fruits of type:"
                disabled={this.disabled}
                type="filter"
                onChange={this.handleChange}
                value={this.chips}
            />,
            <limel-example-controls>
                <limel-switch
                    label="Disabled"
                    onChange={this.setDisabled}
                    value={this.disabled}
                />
            </limel-example-controls>,
        ];
    }

    private handleChange = (event: LimelChipSetCustomEvent<Chip>) => {
        const updatedChips = [...this.chips];
        if (event.detail.id !== CHIP_SELECET_ALL_ID) {
            updatedChips[0].selected = false;
        }

        if (event.detail.id === CHIP_SELECET_ALL_ID && event.detail.selected) {
            for (const chip of updatedChips) {
                chip.selected = false;
            }
        }

        const index = this.chips.findIndex(
            (chips) => chips.id === event.detail.id
        );
        updatedChips[index] = event.detail;
        this.chips = updatedChips;
    };

    private setDisabled = (event: CustomEvent<boolean>) => {
        this.disabled = event.detail;
    };

    private setAllBadgeValue() {
        let badgeValue = 0;
        for (const chip of this.chips) {
            if (
                chip.id !== CHIP_SELECET_ALL_ID &&
                typeof chip.badge === 'object' &&
                typeof chip.badge.label === 'number'
            ) {
                badgeValue += chip.badge.label;
            }
        }
        this.chips[0].badge = { label: badgeValue, description: 'results' };
    }
}
