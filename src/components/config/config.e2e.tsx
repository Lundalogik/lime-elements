import { render, h } from '@stencil/vitest';

describe('limel-config, when the default language changes', () => {
    // `render` takes down what an earlier `render` put on the page, and a
    // component that is not on the page is not updated.
    async function setDefaultLanguage(defaultLanguage?: string) {
        const config = document.createElement('limel-config');
        config.config = { defaultLanguage };
        document.body.append(config);
        await config.componentOnReady();
        config.remove();
    }

    afterEach(async () => {
        await setDefaultLanguage();
    });

    it('writes the labels of a component that has already rendered in the new language', async () => {
        const { root, waitForChanges } = await render(
            <limel-linear-progress value={0.5} />
        );
        await waitForChanges();
        expect(root.getAttribute('aria-label')).toBe('Progress bar');

        await setDefaultLanguage('sv');
        await vi.waitFor(() => {
            expect(root.getAttribute('aria-label')).toBe('Förloppsindikator');
        });
    });

    it('writes the numbers of a component that has already rendered in the new language', async () => {
        const { root, waitForChanges } = await render(
            <limel-pagination page={1} pageSize={1} totalItems={9840} />
        );
        await waitForChanges();
        const lastPage = () =>
            root.shadowRoot.querySelector('button.page[data-page="9840"]')
                ?.textContent;
        expect(lastPage()).toBe('9,840');

        await setDefaultLanguage('sv');
        await vi.waitFor(() => {
            expect(lastPage()).toBe('9\u{A0}840');
        });
    });

    it('does not change a component that has a language of its own', async () => {
        const { root, waitForChanges } = await render(
            <limel-linear-progress value={0.5} language="de" />
        );
        await waitForChanges();

        await setDefaultLanguage('sv');
        await waitForChanges();

        expect(root.getAttribute('aria-label')).toBe('Fortschrittsbalken');
    });
});
