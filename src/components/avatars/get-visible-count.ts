/**
 * The geometry of the avatars. The size is in `rem`. The overlap and the
 * spread are fractions of the size, and the ring is in `rem`. They are given
 * to the component's styles as custom properties, so the styles and the
 * calculations share them.
 * @internal
 */
export const avatarGeometry = {
    defaultSize: 2.5,
    overlap: 0.25,
    spread: 0.35,
    ring: 0.125,
};

const tolerance = 0.01;

/**
 * The number of avatars that `maxVisible` asks for. A `+1` tile needs the
 * same room as the avatar it would hide, so the avatar is shown instead.
 *
 * @param total - the number of avatars there are
 * @param maxVisible - the number of avatars that the consumer asks to show
 * @returns the number of avatars to show, if there is room for them
 * @internal
 */
export function getRequestedCount(total: number, maxVisible: number): number {
    const max = Math.max(0, Math.floor(maxVisible) || 0);

    return total <= max + 1 ? total : max;
}

/**
 * The number of places in a row that shows `count` of `total` avatars. The
 * avatars that are left out share one more place, for the `+X` tile.
 *
 * @param total - the number of avatars there are
 * @param count - the number of avatars that are shown
 * @returns the number of avatars and `+X` tiles in the row
 * @internal
 */
export function getSlotCount(total: number, count: number): number {
    return count < total ? count + 1 : count;
}

/**
 * The width, in `rem`, of a row of `slots` avatars, including the room that
 * the avatars need to move apart when one of them is hovered.
 *
 * @param slots - the number of avatars and `+X` tiles in the row
 * @param size - the size of an avatar, in `rem`
 * @returns the width in `rem`
 * @internal
 */
export function getRowWidth(
    slots: number,
    size = avatarGeometry.defaultSize
): number {
    if (slots <= 0) {
        return 0;
    }

    const { ring } = avatarGeometry;
    const overlap = size * avatarGeometry.overlap;
    const spread = size * avatarGeometry.spread;

    return size + (slots - 1) * (size - overlap) + 2 * (spread + ring);
}

/**
 * The number of avatars to show, which is as many as the consumer asks for,
 * unless there is not enough room for them and the `+X` tile.
 *
 * @param total - the number of avatars there are
 * @param maxVisible - the number of avatars that the consumer asks to show
 * @param availableWidth - the room there is, in `rem`. Everything is shown
 * as requested when this is not known yet.
 * @param size - the size of an avatar, in `rem`
 * @returns the number of avatars to show
 * @internal
 */
export function getVisibleCount(
    total: number,
    maxVisible: number,
    availableWidth?: number,
    size = avatarGeometry.defaultSize
): number {
    const requested = getRequestedCount(total, maxVisible);
    if (!availableWidth || availableWidth <= 0) {
        return requested;
    }

    for (let count = requested; count > 0; count--) {
        const slots = getSlotCount(total, count);
        if (getRowWidth(slots, size) <= availableWidth + tolerance) {
            return count;
        }
    }

    return total === 1 ? 1 : 0;
}
