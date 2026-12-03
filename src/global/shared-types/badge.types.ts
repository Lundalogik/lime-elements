import { Color } from './color.types';

/**
 * A badge: the label that it shows, what it is about, and its colors.
 * `limel-badge` shows the `label` and the `description`. A component that
 * accepts a `Badge` in its `badge` property also gives the badge its colors.
 * @public
 */
export interface Badge {
    /**
     * Label to display in the badge.
     * Numeric labels larger than 999 will be rounded and abbreviated.
     * String labels get truncated if their length is longer than
     * six characters.
     * A component that shows no badge for the number `0` shows none for a
     * `Badge` with the label `0` either. The dock and the menu show the
     * number `0`, so they show a `Badge` with the label `0` as well.
     */
    label?: number | string;

    /**
     * Says what the badge is about, for example "unread emails".
     * Screen readers read it after the label: the full number, not the
     * abbreviated one, and the same text is shown in a tooltip on hover.
     * Without a `label`, the description alone is read and shown, which
     * makes it possible to describe a badge that is only a dot, for example
     * "New activity".
     */
    description?: string;

    /**
     * Color of the text in the badge.
     * Set it together with `backgroundColor`, so that the text stays
     * readable against the background.
     */
    color?: Color;

    /**
     * Background color of the badge.
     * Set it together with `color`, so that the text stays readable against
     * the background.
     */
    backgroundColor?: Color;

    /**
     * Maximum width of the badge, as a CSS length, for example `5rem`.
     * A label that is wider than this is truncated. Without it, the badge
     * is at most `2.75rem` wide.
     */
    maxWidth?: string;
}
