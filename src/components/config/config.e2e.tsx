import { render, h } from '@stencil/vitest';
import { userEvent } from 'vitest/browser';

// Follows the shadow roots, where the calendar of a date picker is.
function findDeep(
    selector: string,
    root: ParentNode = document
): Element | null {
    const found = root.querySelector(selector);
    if (found) {
        return found;
    }

    for (const element of root.querySelectorAll('*')) {
        const inside =
            element.shadowRoot && findDeep(selector, element.shadowRoot);
        if (inside) {
            return inside;
        }
    }

    return null;
}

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

    it('writes the calendar of a date picker that has already opened in the new language', async () => {
        const input = document.createElement('input');
        document.body.append(input);
        const { root, waitForChanges } = await render(
            <limel-flatpickr-adapter
                type="date"
                isOpen={true}
                value={new Date(2026, 0, 24)}
            />
        );
        await waitForChanges();
        // The calendar is made once the input is given, after the first render.
        root.inputElement = input;
        await waitForChanges();
        const month = () =>
            root.shadowRoot.querySelector('.flatpickr-monthDropdown-month')
                ?.textContent;
        await vi.waitFor(() => {
            expect(month()).toBe('January');
        });

        try {
            await setDefaultLanguage('sv');

            await vi.waitFor(() => {
                expect(month()).toBe('januari');
            });
        } finally {
            input.remove();
        }
    });

    it('keeps the focus in the calendar of a date picker when the language changes', async () => {
        const input = document.createElement('input');
        document.body.append(input);
        const { root, waitForChanges } = await render(
            <limel-flatpickr-adapter
                type="date"
                isOpen={true}
                value={new Date(2026, 0, 24)}
            />
        );
        await waitForChanges();
        root.inputElement = input;
        await waitForChanges();
        const focusedDay = () =>
            root.shadowRoot.activeElement?.classList.contains('flatpickr-day');
        await vi.waitFor(async () => {
            expect(await root.focusDay()).toBe(true);
        });
        expect(focusedDay()).toBe(true);

        try {
            await setDefaultLanguage('sv');
            await vi.waitFor(() => {
                expect(
                    root.shadowRoot.querySelector(
                        '.flatpickr-monthDropdown-month'
                    )?.textContent
                ).toBe('januari');
            });

            await vi.waitFor(() => {
                expect(focusedDay()).toBe(true);
            });
        } finally {
            input.remove();
        }
    });

    it('keeps the focus in the hour field of a time picker when the language changes', async () => {
        const input = document.createElement('input');
        document.body.append(input);
        const { root, waitForChanges } = await render(
            <limel-flatpickr-adapter
                type="time"
                isOpen={true}
                value={new Date(2026, 0, 24, 10, 30)}
            />
        );
        await waitForChanges();
        root.inputElement = input;
        await waitForChanges();
        const hour = () =>
            root.shadowRoot.querySelector<HTMLElement>('.flatpickr-hour');
        await vi.waitFor(() => {
            expect(hour()).not.toBeNull();
        });
        hour().focus();
        const firstHour = hour();

        try {
            await setDefaultLanguage('sv');
            await vi.waitFor(() => {
                expect(hour()).not.toBe(firstHour);
            });

            expect(root.shadowRoot.activeElement).toBe(hour());
        } finally {
            input.remove();
        }
    });

    it('leaves the focus where it is when the language changes and the calendar has none', async () => {
        const input = document.createElement('input');
        document.body.append(input);
        const { root, waitForChanges } = await render(
            <limel-flatpickr-adapter
                type="date"
                isOpen={true}
                value={new Date(2026, 0, 24)}
            />
        );
        await waitForChanges();
        root.inputElement = input;
        await waitForChanges();
        input.focus();

        try {
            await setDefaultLanguage('sv');
            await vi.waitFor(() => {
                expect(
                    root.shadowRoot.querySelector(
                        '.flatpickr-monthDropdown-month'
                    )?.textContent
                ).toBe('januari');
            });

            expect(document.activeElement).toBe(input);
        } finally {
            input.remove();
        }
    });

    it('drops the error of a date picker when the language changes', async () => {
        const { root, waitForChanges } = await render(
            <limel-date-picker label="When" type="date" />
        );
        await waitForChanges();
        const input = root.shadowRoot
            .querySelector('limel-input-field')
            .shadowRoot.querySelector('input');
        const liveRegion = root.shadowRoot.querySelector('[aria-live]');
        await userEvent.click(input);
        await userEvent.type(input, 'not a date');
        await userEvent.keyboard('{Enter}');
        await expect
            .poll(() => liveRegion.textContent)
            .toMatch(/^Enter a valid date/);

        await setDefaultLanguage('sv');

        await expect.poll(() => liveRegion.textContent).toBe('');
    });

    it('writes the open calendar of a date picker in the new language', async () => {
        const { root, waitForChanges } = await render(
            <limel-date-picker label="When" type="date" />
        );
        await waitForChanges();
        const input = root.shadowRoot
            .querySelector('limel-input-field')
            .shadowRoot.querySelector('input');
        await userEvent.click(input);
        const month = () =>
            findDeep('.flatpickr-monthDropdown-month')?.textContent;
        await expect.poll(month).toBe('January');

        await setDefaultLanguage('sv');

        await expect.poll(month).toBe('januari');
    });

    it('keeps the focus in the year of a date picker when the language changes', async () => {
        const input = document.createElement('input');
        document.body.append(input);
        const { root, waitForChanges } = await render(
            <limel-flatpickr-adapter
                type="date"
                isOpen={true}
                value={new Date(2026, 0, 24)}
            />
        );
        await waitForChanges();
        root.inputElement = input;
        await waitForChanges();
        const year = () =>
            root.shadowRoot.querySelector<HTMLElement>('.cur-year');
        await vi.waitFor(() => {
            expect(year()).not.toBeNull();
        });
        year().focus();
        const firstYear = year();

        try {
            await setDefaultLanguage('sv');
            await vi.waitFor(() => {
                expect(year()).not.toBe(firstYear);
            });

            expect(root.shadowRoot.activeElement).toBe(year());
        } finally {
            input.remove();
        }
    });

    it('writes the numbers of the jump field of a pagination in the new language', async () => {
        const { root, waitForChanges } = await render(
            <limel-pagination-jump open={true} page={1} pageCount={9840} />
        );
        await waitForChanges();
        const placeholder = () =>
            root.shadowRoot.querySelector('limel-input-field')?.placeholder;
        await vi.waitFor(() => {
            expect(placeholder()).toContain('9,840');
        });

        await setDefaultLanguage('sv');

        await vi.waitFor(() => {
            expect(placeholder()).toContain('9\u{A0}840');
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
