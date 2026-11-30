import { render, h } from '@stencil/vitest';
import { vi } from 'vitest';
import { getAccessibleNames } from '../../util/test/accessibility-tree';
import { getDeepActiveElement } from '../../util/get-deep-active-element';

async function openHelp(help: ReturnType<typeof h>) {
    const { root, waitForChanges } = await render(help);
    await waitForChanges();

    const trigger = root.shadowRoot.querySelector('button');
    trigger.focus();
    trigger.click();
    await waitForChanges();

    return { root, trigger, waitForChanges };
}

const getSurface = () =>
    document.querySelector('limel-popover-surface') as HTMLElement;

describe('limel-help', () => {
    it('names the popup after what the help is about', async () => {
        await openHelp(
            <limel-help value="Some help" accessibleLabel="Delivery address" />
        );

        await vi.waitFor(async () => {
            expect(await getAccessibleNames('dialog')).toEqual([
                'Help about Delivery address',
            ]);
        });
    });

    it('names the popup "Help" without an accessibleLabel', async () => {
        await openHelp(<limel-help value="Some help" />);

        await vi.waitFor(async () => {
            expect(await getAccessibleNames('dialog')).toEqual(['Help']);
        });
    });

    it('names the popup in the language of the component', async () => {
        await openHelp(
            <limel-help
                value="Some help"
                accessibleLabel="Leveransadress"
                language="sv"
            />
        );

        await vi.waitFor(async () => {
            expect(await getAccessibleNames('dialog')).toEqual([
                'Hjälp om Leveransadress',
            ]);
        });
    });

    it('leaves the custom trigger text out of the name of the popup', async () => {
        await openHelp(
            <limel-help
                value="Some help"
                trigger="Tip"
                accessibleLabel="Delivery address"
            />
        );

        await vi.waitFor(async () => {
            expect(await getAccessibleNames('dialog')).toEqual([
                'Help about Delivery address',
            ]);
        });
    });

    it('moves the focus into the popup when the help opens', async () => {
        await openHelp(
            <limel-help value="Some help" accessibleLabel="Delivery address" />
        );

        await vi.waitFor(() => {
            expect(document.activeElement).toBe(getSurface());
        });
    });

    it('gives the focus back to the button when Escape closes the help', async () => {
        const { trigger } = await openHelp(
            <limel-help value="Some help" accessibleLabel="Delivery address" />
        );
        await vi.waitFor(() => {
            expect(document.activeElement).toBe(getSurface());
        });

        document.dispatchEvent(
            new KeyboardEvent('keydown', {
                key: 'Escape',
                bubbles: true,
                cancelable: true,
            })
        );

        await vi.waitFor(() => {
            expect(getDeepActiveElement()).toBe(trigger);
        });
    });
});
