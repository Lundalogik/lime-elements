import { Button, LimelButtonGroupCustomEvent } from '@limetech/lime-elements';
import { Component, State, h } from '@stencil/core';
/**
 * Button group with badges
 *
 * Badges can be used to add further contextual information.
 * For example, if the component is used to filter a set of data
 * the badges could visualize the number of entries
 * for each filter option.
 *
 * The badge can be a `number` or a `string`, but a screen reader user then
 * hears only the number. Pass a `Badge` instead, and set
 * its `description` to say what the number counts. A screen reader then
 * reads the name of the button followed by "9 tasks", for example.
 * A `Badge` can also have `color`, `backgroundColor` and `maxWidth`.
 * Read more about how the badge truncates or abbreviates the
 * provided label [here](#/component/limel-badge/).
 */
@Component({
    tag: 'limel-example-button-group-badges',
    shadow: true,
})
export class ButtonGroupBadgesExample {
    @State()
    private buttons: Button[] = [
        {
            id: '1',
            title: 'Overdue',
            badge: { label: '50+', description: 'tasks' },
        },
        {
            id: '2',
            title: 'Today',
            badge: { label: 9, description: 'tasks' },
            selected: true,
        },
        {
            id: '3',
            title: 'Upcoming',
            badge: { label: 23, description: 'tasks' },
        },
        {
            id: '4',
            title: 'Future',
            badge: { label: 62, description: 'tasks' },
        },
    ];

    public render() {
        return [
            <limel-button-group
                onChange={this.handleChange}
                value={this.buttons}
            />,
        ];
    }

    private handleChange = (event: LimelButtonGroupCustomEvent<Button>) => {
        const changedButton = event.detail;
        console.log(changedButton);

        this.buttons = this.buttons.map((button) => {
            return {
                ...button,
                selected: button.id === changedButton.id,
            };
        });
    };
}
