import { render, h } from '@stencil/vitest';

describe('limel-icon-button', () => {
    describe('smoke test', () => {
        it('displays the correct label on the tooltip', async () => {
            const { root, waitForChanges } = await render(
                <limel-icon-button
                    icon="unit-test"
                    label="Add favorite"
                ></limel-icon-button>
            );
            await waitForChanges();

            const tooltip = root.shadowRoot!.querySelector('limel-tooltip');
            expect(tooltip).not.toBeNull();
            expect(tooltip.getAttribute('label')).toEqual('Add favorite');
        });
    });
});

test('limel-icon-button: follows a change of the tabindex of the host', async () => {
    const { root, waitForChanges } = await render(
        <limel-icon-button icon="star" label="Star" />
    );
    await waitForChanges();
    const getButton = () => root.shadowRoot.querySelector('button');

    root.setAttribute('tabindex', '-1');
    await vi.waitFor(() => {
        expect(getButton().getAttribute('tabindex')).toBe('-1');
    });

    root.removeAttribute('tabindex');
    await vi.waitFor(() => {
        expect(getButton().hasAttribute('tabindex')).toBe(false);
    });
});
