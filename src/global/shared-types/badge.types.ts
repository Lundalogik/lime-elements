/**
 * The properties of the `limel-badge` component: the label that it shows,
 * and what the badge is about.
 * @public
 */
export interface Badge {
    /**
     * Label to display in the badge.
     * Numeric labels larger than 999 will be rounded and abbreviated.
     * String labels get truncated if their length is longer than
     * six characters.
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
}
