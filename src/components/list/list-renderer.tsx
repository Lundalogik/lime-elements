import { ListItem } from '../list-item/list-item.types';
import { ListSeparator } from '../../global/shared-types/separator.types';
import { h } from '@stencil/core';
import { ListRendererConfig } from './list-renderer-config';

export class ListRenderer {
    private defaultConfig: ListRendererConfig = {
        isOpen: true,
        badgeIcons: false,
    };

    private config: ListRendererConfig;

    private applyTabIndexToItemAtIndex: number;

    public render(
        items: Array<ListItem | ListSeparator>,
        config: ListRendererConfig = {}
    ) {
        items ||= [];
        this.config = { ...this.defaultConfig, ...config };

        let role;
        switch (this.config.type) {
            case 'checkbox': {
                role = 'group';
                break;
            }
            case 'radio': {
                role = 'radiogroup';
                break;
            }
            default: {
                role = 'listbox';
            }
        }

        this.applyTabIndexToItemAtIndex =
            this.getIndexForWhichToApplyTabIndex(items);

        return (
            <ul
                class="mdc-deprecated-list"
                role={role}
                aria-label={this.config.accessibleLabel}
                aria-orientation={this.getAriaOrientation(role)}
            >
                {items.map(this.renderListItem)}
            </ul>
        );
    }

    /**
     * `aria-orientation` is valid for `listbox` and `radiogroup`,
     * but not for group (used for checkboxes).
     * @param role
     */
    private getAriaOrientation = (role: string) => {
        if (role === 'listbox' || role === 'radiogroup') {
            return 'vertical';
        }
        return null;
    };

    /**
     * Determine which ListItem should get `tab-index="0"`,
     * and return its index in items. Returns `undefined` if
     * the list has no enabled items, in which case every row
     * gets tabindex="-1".
     * See https://github.com/material-components/material-components-web/tree/e66a43a75fef4f9179e24856649518e15e279a04/packages/mdc-list#accessibility
     *
     * @param items - the items of the list, including any `ListSeparator`:s
     * @returns the index as per the description
     */
    private getIndexForWhichToApplyTabIndex = (
        items: Array<ListItem | ListSeparator>
    ) => {
        let result;
        for (const [i, entry] of items.entries()) {
            if ('separator' in entry) {
                // Ignore ListSeparator
            } else {
                const item = entry as ListItem<any>;
                if (item.disabled) {
                    // Skip disabled items - they should never get tabindex="0"
                    continue;
                }

                if (item.selected) {
                    result = i;
                    break;
                }

                if (result === undefined) {
                    result = i;
                    // Do NOT break, as any later item with
                    // `selected=true` should get the tab-index instead!
                }
            }
        }

        return result;
    };

    /**
     * Render a single list item
     *
     * @param item - the item to render
     * @param index - the index the item had in the `items` array
     * @returns the list item
     */
    private renderListItem = (
        item: ListItem | ListSeparator,
        index: number
    ) => {
        if ('separator' in item) {
            return (
                <li
                    class="mdc-deprecated-list-divider"
                    role="separator"
                    key={`sep-${index}`}
                >
                    {this.renderTextForSeparator(item)}
                    <div class="limel-list-divider-line" />
                </li>
            );
        }

        // Every row gets a tabindex, so it can receive focus when the arrow
        // keys move to it. `MDCList.layout()` would also give `-1` to the
        // rows without one, but only to those that exist when it runs, so
        // rows rendered after it would not be focusable. Disabled rows get
        // `-1` as well, since MDC's arrow navigation does not skip them.
        const attributes: { tabindex: string } = {
            tabindex: index === this.applyTabIndexToItemAtIndex ? '0' : '-1',
        };

        let itemType: 'radio' | 'checkbox' | 'option' | 'listitem';
        if (this.config.type === 'radio' || this.config.type === 'checkbox') {
            itemType = this.config.type;
        } else if (this.config.type === 'selectable') {
            itemType = 'option';
        } else {
            itemType = 'listitem';
        }

        const key = (item as any).id ?? `item-${index}`;
        const classNames = {
            'mdc-deprecated-list-item': true, // required for keyboard navigation with arrow keys
            'mdc-deprecated-list-item--disabled': !!item.disabled, // MDC’s foundation checks for the disabled class before toggling selected state
        };
        return (
            <limel-list-item
                key={key}
                class={classNames}
                {...attributes}
                data-index={index}
                type={itemType}
                text={item.text}
                secondaryText={item.secondaryText}
                icon={item.icon}
                image={item.image}
                initials={item.initials}
                primaryComponent={item.primaryComponent}
                badgeIcon={this.config.badgeIcons}
                iconSize={this.config.iconSize}
                selected={item.selected}
                disabled={item.disabled}
                actions={item.actions}
            />
        );
    };

    private renderTextForSeparator = (item: ListSeparator) => {
        if ('text' in item) {
            return <h2 class="limel-list-divider-title">{item.text}</h2>;
        }
    };
}
