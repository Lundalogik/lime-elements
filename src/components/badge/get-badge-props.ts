import { Badge } from '../../global/shared-types/badge.types';

type BadgeProps = Pick<Badge, 'label' | 'description'> & {
    style?: Record<string, string>;
};

/**
 * Get the properties to pass on to a `limel-badge`.
 * This helps in showing the right badge, both if the consumer only types
 * `badge: number | string`, and if they use the `Badge` interface, which
 * can also carry the colors and the description of the badge.
 *
 * @param badge - The badge to get the properties from.
 * @returns - The `label`, the `description` and the `style` to set on the `limel-badge`.
 */
export function getBadgeProps(badge: BadgeValue): BadgeProps {
    if (!isBadge(badge)) {
        return { label: badge };
    }

    return {
        label: badge.label,
        description: badge.description,
        style: getBadgeStyle(badge),
    };
}

/**
 * Whether there is a badge to show. A number or a string shows one unless
 * it is `0` or an empty string. A `Badge` does not show one if its label
 * is `0`, or if it has neither a label nor a description.
 *
 * @param badge - The badge to check.
 * @returns - `true` if a component should show a badge.
 */
export function hasBadge(badge: BadgeValue): boolean {
    if (!isBadge(badge)) {
        return !!badge;
    }

    if (badge.label === 0) {
        return false;
    }

    return hasLabel(badge.label) || !!badge.description;
}

/**
 * Get the text that a screen reader reads for a badge: the full label,
 * followed by the description.
 * Use it for a component that names itself with `aria-label`, because the
 * name is then not computed from the content, where the badge writes it.
 *
 * @param badge - The badge to get the text from.
 * @returns - The text, or an empty string if the badge has neither a label nor a description.
 */
export function getBadgeText(badge: BadgeValue): string {
    const { label, description } = getBadgeProps(badge);

    return [hasLabel(label) ? String(label) : '', description]
        .filter(Boolean)
        .join(' ');
}

type BadgeValue = number | string | Badge | undefined;

function isBadge(badge: unknown): badge is Badge {
    return typeof badge === 'object' && badge !== null;
}

function hasLabel(label: Badge['label']) {
    return label !== undefined && label !== null && label !== '';
}

function getBadgeStyle(badge: Badge) {
    const style: Record<string, string> = {};
    if (badge.backgroundColor) {
        style['--badge-background-color'] = badge.backgroundColor;
    }

    if (badge.color) {
        style['--badge-text-color'] = badge.color;
    }

    if (badge.maxWidth) {
        style['--badge-max-width'] = badge.maxWidth;
    }

    return Object.keys(style).length > 0 ? style : undefined;
}
