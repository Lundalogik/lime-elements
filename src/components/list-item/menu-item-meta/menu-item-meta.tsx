import { Component, Host, Prop, h } from '@stencil/core';
import { normalizeHotkeyString } from '../../../util/hotkeys';
import { Badge } from '../../../global/shared-types/badge.types';
import { getBadgeProps } from '../../badge/get-badge-props';

/**
 * Meta content for menu list items
 *
 * This sub-component is intended to be passed as `primaryComponent`
 * to `limel-list-item`, when it is used in the menu list.
 * It includes command text, badge, and chevron, which are the
 * features of menu list items.
 *
 * @private
 */
@Component({
    tag: 'limel-menu-item-meta',
    shadow: true,
    styleUrl: 'menu-item-meta.scss',
})
export class MenuItemMeta {
    /**
     * Use to display optional keyboard shortcut or command hint, e.g. `⌘ + K`
     */
    @Prop({ reflect: true })
    public commandText?: string;

    /**
     * Hotkey to display. When provided, `commandText` is ignored.
     */
    @Prop({ reflect: true })
    public hotkey?: string;

    /**
     * Will be set to `true` when the menu item is disabled.
     */
    @Prop({ reflect: true })
    public disabled = false;

    /**
     * Optional badge. Use a `Badge` to also say what the badge counts,
     * and to give it colors.
     */
    @Prop()
    public badge?: string | number | Badge;

    /**
     * Shows a submenu chevron to indicate nested items
     */
    @Prop()
    public showChevron = false;

    public render() {
        return (
            <Host>
                {this.renderCommandText()}
                {this.renderBadge()}
                {this.renderChevron()}
            </Host>
        );
    }

    private renderCommandText() {
        if (this.hotkey) {
            const hotkey = normalizeHotkeyString(this.hotkey);
            if (hotkey) {
                return <limel-hotkey value={hotkey} disabled={this.disabled} />;
            }
        }

        if (!this.commandText) {
            return;
        }

        return <span class="command-text">{this.commandText}</span>;
    }

    private renderBadge() {
        if (this.badge === undefined) {
            return;
        }

        const { label, ...props } = getBadgeProps(this.badge);

        return (
            <limel-badge
                {...props}
                label={label === undefined ? undefined : String(label)}
            />
        );
    }

    private renderChevron() {
        if (!this.showChevron) {
            return;
        }

        return <div class="chevron" aria-hidden="true" />;
    }
}
