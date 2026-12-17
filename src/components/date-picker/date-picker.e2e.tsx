import { render, h } from '@stencil/vitest';
import { userEvent } from 'vitest/browser';
import { getAccessibleProperties } from '../../util/test/accessibility-tree';

describe('limel-date-picker readonly state', () => {
    it('is announced as read only, and not as disabled', async () => {
        const { waitForChanges } = await render(
            <limel-date-picker
                label="When"
                type="date"
                value={new Date('2026-01-02T00:00:00')}
                readonly={true}
            />
        );
        await waitForChanges();

        expect(await getAccessibleProperties('textbox')).toEqual([
            expect.objectContaining({ readonly: true, disabled: false }),
        ]);
    });
});

describe('limel-date-picker hidden attribute', () => {
    it('hides the date picker', async () => {
        const { root, waitForChanges } = await render(
            <limel-date-picker label="When" type="date" hidden={true} />
        );
        await waitForChanges();

        expect(getComputedStyle(root).display).toBe('none');
    });
});

describe('limel-date-picker calendar', () => {
    it('opens below the field without covering it', async () => {
        const { root, waitForChanges } = await render(
            <limel-date-picker
                label="When"
                type="date"
                value={new Date('2026-01-02T00:00:00')}
            />
        );
        await waitForChanges();
        const field = root.shadowRoot.querySelector('limel-input-field');

        await userEvent.click(field.shadowRoot.querySelector('input'));

        const calendarTop = () =>
            document
                .querySelector('.limel-portal--container.is-visible')
                ?.getBoundingClientRect().top;
        await expect
            .poll(calendarTop)
            .toBeGreaterThanOrEqual(field.getBoundingClientRect().bottom);
    });
});
