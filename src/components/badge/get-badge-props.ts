import { Badge } from '../../global/shared-types/badge.types';

/**
 * Get the text that a screen reader reads for a badge: the full label,
 * followed by the description.
 *
 * @param badge - The badge to get the text from.
 * @returns - The text, or an empty string if the badge has neither a label nor a description.
 */
export function getBadgeText(badge: Badge): string {
    return [hasLabel(badge.label) ? String(badge.label) : '', badge.description]
        .filter(Boolean)
        .join(' ');
}

function hasLabel(label: Badge['label']) {
    return label !== undefined && label !== null && label !== '';
}
