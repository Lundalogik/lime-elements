import { Badge } from '../../global/shared-types/badge.types';
import { Color } from '../../global/shared-types/color.types';
import { Icon, IconName } from '../../global/shared-types/icon.types';

/**
 * Tab interface.
 * @public
 */
export interface Tab {
    /**
     * Id of the tab. Must be unique.
     */
    id: number | string;

    /**
     * Text to display inside the tab.
     */
    text?: string;

    /**
     * Name of the icon to use.
     */
    icon?: IconName | Icon;

    /**
     * True if the tab should be selected.
     */
    active?: boolean;

    /**
     * Color of the icon.
     *
     * @deprecated This property is deprecated and will be removed soon!
     *
     * Use the new `Icon` interface instead and write:
     * ```
     * icon {
     *    name: string,
     *    color: string,
     * },
     * ```
     */
    iconColor?: Color;

    /**
     * Shows a badge within the tab. Use a number or a string for the label
     * of the badge, or a `Badge` to also say what the badge counts, and to
     * give it colors.
     */
    badge?: number | string | Badge;
}

/**
 * Describes a tab that the user has moved to a new place.
 * @public
 */
export interface TabReorderEvent {
    /**
     * The tab that was moved
     */
    tab: Tab;

    /**
     * The position that the tab had in `tabs` before it was moved
     */
    fromIndex: number;

    /**
     * The position that the tab gets in `tabs` after it has been moved
     */
    toIndex: number;
}
