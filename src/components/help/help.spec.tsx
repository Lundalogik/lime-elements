import { render, h } from '@stencil/vitest';

async function renderTrigger(help: ReturnType<typeof h>) {
    const { root, waitForChanges } = await render(help);
    await waitForChanges();

    return root.shadowRoot.querySelector('button');
}

test('the trigger is named "Help" without an accessibleLabel', async () => {
    const trigger = await renderTrigger(<limel-help value="Some help" />);

    expect(trigger).toHaveAttribute('aria-label', 'Help');
});

test('the default name of the trigger is in the language of the component', async () => {
    const trigger = await renderTrigger(
        <limel-help value="Some help" language="sv" />
    );

    expect(trigger).toHaveAttribute('aria-label', 'Hjälp');
});

test('a custom trigger text is the name of the trigger without an accessibleLabel', async () => {
    const trigger = await renderTrigger(
        <limel-help value="Some help" trigger="Tip" />
    );

    expect(trigger).not.toHaveAttribute('aria-label');
});

test('the accessibleLabel says what the help is about', async () => {
    const trigger = await renderTrigger(
        <limel-help value="Some help" accessibleLabel="Delivery address" />
    );

    expect(trigger).toHaveAttribute(
        'aria-label',
        'Help about Delivery address'
    );
});

test('the name of the trigger is in the language of the component', async () => {
    const trigger = await renderTrigger(
        <limel-help
            value="Some help"
            accessibleLabel="Leveransadress"
            language="sv"
        />
    );

    expect(trigger).toHaveAttribute('aria-label', 'Hjälp om Leveransadress');
});

test('a custom trigger text stays in the name of the trigger', async () => {
    const trigger = await renderTrigger(
        <limel-help
            value="Some help"
            trigger="Tip"
            accessibleLabel="Delivery address"
        />
    );

    expect(trigger).toHaveAttribute(
        'aria-label',
        'Tip: Help about Delivery address'
    );
});

test.each([
    ['i', 'Billing policy'],
    ['Tip', 'Tipping policy'],
    ['Help', 'Help desk'],
    ['help', 'Phone'],
])(
    'a custom trigger text "%s" is always the start of the name, for "%s"',
    async (trigger, accessibleLabel) => {
        const element = await renderTrigger(
            <limel-help
                value="Some help"
                trigger={trigger}
                accessibleLabel={accessibleLabel}
            />
        );

        expect(element).toHaveAttribute(
            'aria-label',
            `${trigger}: Help about ${accessibleLabel}`
        );
    }
);

test('the name of the trigger follows the accessibleLabel when it changes', async () => {
    const { root, waitForChanges } = await render(
        <limel-help value="Some help" accessibleLabel="Delivery address" />
    );
    await waitForChanges();

    root.accessibleLabel = 'Billing address';
    await waitForChanges();

    expect(root.shadowRoot.querySelector('button')).toHaveAttribute(
        'aria-label',
        'Help about Billing address'
    );
});

test('a trigger without text does not end up in the name of the trigger', async () => {
    const { root, waitForChanges } = await render(
        <limel-help value="Some help" accessibleLabel="Delivery address" />
    );
    await waitForChanges();

    root.trigger = undefined;
    await waitForChanges();

    expect(root.shadowRoot.querySelector('button')).toHaveAttribute(
        'aria-label',
        'Help about Delivery address'
    );
});

describe('without a language', () => {
    afterEach(() => {
        document.documentElement.lang = '';
    });

    test('the name of the trigger is in the language of the page', async () => {
        document.documentElement.lang = 'sv-SE';

        const trigger = await renderTrigger(
            <limel-help value="Some help" accessibleLabel="Leveransadress" />
        );

        expect(trigger).toHaveAttribute(
            'aria-label',
            'Hjälp om Leveransadress'
        );
    });
});
