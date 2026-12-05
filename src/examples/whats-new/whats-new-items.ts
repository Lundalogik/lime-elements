export type ShowcaseItem = {
    componentName: string;
    heading: string;
    description: string;

    /**
     * ISO-like date string, same as previously used
     */
    releaseDate: string;

    /**
     * Release version, e.g. "38.28.0" (the card will prefix with 'v')
     */
    version: string;

    /**
     * Optional type, e.g. "component"
     */
    type?: string;

    /**
     * Set to `true` when the release contains a breaking change
     */
    breaking?: boolean;

    /**
     * The tag name of the demo component to render inside the card
     */
    demoTag: string;
};

export const whatsNewItems: ShowcaseItem[] = [
    {
        componentName: 'Avatars',
        heading: 'Brand new component',
        description:
            'Show the people involved in something as a row of overlapping avatars, with a tooltip for each. The ones that do not fit are gathered in a `+X` tile. Set `type` to `selectable` to let users pick one, and listen to `change`.',
        releaseDate: '2026-12-05',
        version: '40.39.0',
        type: 'component',
        demoTag: 'limel-example-avatars-basic',
    },
    {
        componentName: 'Resize Handle',
        heading: 'Brand new component',
        description:
            'Let users resize a panel or a sheet by dragging a handle on its edge, or by pressing the arrow keys. The handle tells you the size that the user asks for with `changeSize`, and you apply it and pass it back as `value`.',
        releaseDate: '2026-12-05',
        version: '40.39.0',
        type: 'component',
        demoTag: 'limel-example-resize-handle-grab-area',
    },
    {
        componentName: 'Badge',
        heading: 'Color a badge',
        description:
            'Give a `Badge` a `color` and a `backgroundColor` to make one badge stand out, for example to tell kinds of notifications apart. Components with a `badge` property, such as chips, menu items, tabs and dock items, accept a `Badge` and apply the colors to that badge only.\n\nA badge can also be given a `maxWidth`.',
        releaseDate: '2026-12-04',
        version: '40.38.0',
        demoTag: 'limel-whats-new-example-badge-colors',
    },
    {
        componentName: 'Badge',
        heading: 'Say what a badge counts',
        description:
            'A bare number says little. Add a `description`, such as “unread emails”, and screen readers announce it with the number, while everyone else gets it in a tooltip. A large number is also read in full and shown in the tooltip.',
        releaseDate: '2026-12-03',
        version: '40.37.0',
        demoTag: 'limel-whats-new-example-badge-description',
    },
    {
        componentName: 'Initials',
        heading: 'Brand new component',
        description:
            'Shows the initials of a name in a tile, to stand in for a missing picture. List items, chips and pickers now fall back to it when a person has no picture, or when the picture fails to load.',
        releaseDate: '2026-11-26',
        version: '40.28.0',
        type: 'component',
        demoTag: 'limel-whats-new-example-initials',
    },
    {
        componentName: 'Navigation Button',
        heading: 'Brand new component',
        description:
            'A button for moving around the interface, with ready-made types such as `back`, `close`, `expand` and `float`. Each type has its own icon, label and hover behavior. With an `href` it becomes a link.',
        releaseDate: '2026-11-12',
        version: '40.26.0',
        type: 'component',
        demoTag: 'limel-whats-new-example-navigation-button',
    },
    {
        componentName: 'Chart',
        heading: 'Compare several series',
        description:
            'Pass `series` instead of `items` to draw several groups of items side by side, such as deals won and lost each month. Each series gets its own color and a legend. Add `stacked` to pile the series on top of each other.',
        releaseDate: '2026-11-08',
        version: '40.25.0',
        demoTag: 'limel-whats-new-example-chart-series',
    },
    {
        componentName: 'Date Picker',
        heading: 'Type a date directly',
        description:
            'Users can now type a date into the field, and it is committed just like a date picked from the calendar. Text that cannot be read as a date is flagged as invalid, and stays visible until it is corrected.',
        releaseDate: '2026-11-06',
        version: '40.24.0',
        demoTag: 'limel-whats-new-example-date-picker',
    },
    {
        componentName: 'Chart',
        heading: 'Format values',
        description:
            'Use `valueFormat` to write values as `percent`, `currency` or `date`, in the language of the chart. Axes, tooltips and screen reader tables follow along, and large amounts are shortened, such as `1,2 mn`.',
        releaseDate: '2026-11-04',
        version: '40.22.0',
        demoTag: 'limel-whats-new-example-chart-value-format',
    },
    {
        componentName: 'Tab Bar',
        heading: 'Let users reorder tabs',
        description:
            'Set `allowTabReorder` and users can drag the tabs into the order they prefer. The `reorderTab` event reports each move, so you can save the order. Tab Panel supports it too.',
        releaseDate: '2026-10-22',
        version: '40.13.0',
        demoTag: 'limel-whats-new-example-tab-bar-reorder',
    },
    {
        componentName: 'Tab Bar',
        heading: 'Stack the tabs vertically',
        description:
            'Set `orientation` to `vertical` to line the tabs up in a column, with the selected tab merging into the content beside it. Tab Panel supports it too.',
        releaseDate: '2026-10-13',
        version: '40.7.0',
        demoTag: 'limel-whats-new-example-tab-bar-vertical',
    },
    {
        componentName: 'Pagination',
        heading: 'Brand new component',
        description:
            'A control for moving through pages of results. It loads nothing itself: it tells you which page the user picked, and follows the `page` you set. Users can jump to any page by pressing the dots.',
        releaseDate: '2026-09-17',
        version: '40.3.0',
        type: 'component',
        demoTag: 'limel-whats-new-example-pagination',
    },
    {
        componentName: 'Button Group',
        heading: 'Disable a single button',
        description:
            'Set `disabled: true` on one button of a group to take that option away, without disabling the rest.',
        releaseDate: '2026-09-07',
        version: '40.2.0',
        demoTag: 'limel-whats-new-example-button-group-disabled',
    },
    {
        componentName: 'Slider',
        heading: 'Unset the value',
        description:
            'A slider can now be empty. Its `value` accepts `null`, the thumb then rests in the middle showing `↔` instead of a number, and a trailing clear button lets users unset a value they have set.\n\nThe `change` event emits `null` when cleared, so handlers must accept `number | null`.',
        releaseDate: '2026-08-27',
        version: '40.0.0',
        breaking: true,
        demoTag: 'limel-example-slider-unset',
    },
    {
        componentName: 'Chart',
        heading: 'Plot a scatter chart',
        description:
            'The new `scatter` chart type plots each item as a dot at an `[x, y]` coordinate, using both axes as value axes. This makes the shape of the cloud of points — clusters, gaps, and correlation — visible.',
        releaseDate: '2026-07-10',
        version: '39.43.0',
        demoTag: 'limel-whats-new-example-chart-scatter',
    },
    {
        componentName: 'File',
        heading: 'Resize images before upload',
        description:
            'With the `resizeImage` prop, a selected image is downscaled and re-encoded on the user’s device *before* the `change` event fires, reducing upload size and normalizing dimensions and format.',
        releaseDate: '2026-07-08',
        version: '39.42.0',
        demoTag: 'limel-whats-new-example-file-resize',
    },
    {
        componentName: 'Text Editor',
        heading: 'Paste images inline',
        description:
            'Pass an `inlineImages` config and the editor owns the whole paste lifecycle: it shows a thumbnail, calls your `upload`, then swaps in a resizable image. All you provide is the upload function.',
        releaseDate: '2026-07-08',
        version: '39.41.0',
        demoTag: 'limel-example-text-editor-with-inline-images-base64',
    },
    {
        componentName: 'File',
        heading: 'Report the state of each file',
        description:
            'Individual files can now carry their own `loading`, `progress`, `invalid` and `statusText` state, so a file that is uploading, failing validation, or being optimized can say so on its own chip.',
        releaseDate: '2026-07-02',
        version: '39.39.0',
        demoTag: 'limel-whats-new-example-file-progress',
    },
    {
        componentName: 'Form',
        heading: 'Reveal all validation errors',
        description:
            'Setting `revealErrors` to `true` lights up every invalid field at once, instead of waiting for each one to be visited. Collapsed sections and array items are marked as invalid too, so nothing hides.\n\nTry it: fill in one field, then press Save.',
        releaseDate: '2026-06-05',
        version: '39.30.0',
        demoTag: 'limel-whats-new-example-form-reveal-errors',
    },
];
