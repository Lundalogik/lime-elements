import { render, h } from '@stencil/vitest';
import { userEvent } from 'vitest/browser';
import { getAccessibleNames } from '../../util/test/accessibility-tree';

async function renderAndWait(element: ReturnType<typeof h>) {
    const result = await render(element);
    await result.waitForChanges();

    return result;
}

const getTooltip = (root: HTMLElement) =>
    root.shadowRoot.querySelector('limel-tooltip');

describe('limel-badge', () => {
    describe('a screen reader', () => {
        it('reads the full number instead of the abbreviated one', async () => {
            await renderAndWait(<limel-badge label={1234} />);

            expect(await getAccessibleNames('StaticText')).toEqual(['1234']);
        });

        it('reads the label only once', async () => {
            await renderAndWait(<limel-badge label={5} />);

            expect(await getAccessibleNames('StaticText')).toEqual(['5']);
        });

        it('reads a zero', async () => {
            await renderAndWait(<limel-badge label={0} />);

            expect(await getAccessibleNames('StaticText')).toEqual(['0']);
        });

        it('says nothing for a dot', async () => {
            await renderAndWait(<limel-badge />);

            expect(await getAccessibleNames('StaticText')).toEqual([]);
        });

        it('reads the full number as a part of the name of a button', async () => {
            await renderAndWait(
                <button type="button">
                    Inbox
                    <limel-badge label={1234} />
                </button>
            );

            expect(await getAccessibleNames('button')).toEqual(['Inbox 1234']);
        });

        it('reads the full number as a part of the name of a link', async () => {
            await renderAndWait(
                <a href="#inbox">
                    Inbox
                    <limel-badge label={1234} />
                </a>
            );

            expect(await getAccessibleNames('link')).toEqual(['Inbox 1234']);
        });
    });

    describe('the tooltip', () => {
        it('shows the full number of an abbreviated badge', async () => {
            const { root } = await renderAndWait(<limel-badge label={9951} />);

            expect(getTooltip(root).label).toBe('9951');
        });

        it('shows a truncated text in full', async () => {
            const { root } = await renderAndWait(
                <limel-badge label="Element" />
            );

            expect(getTooltip(root).label).toBe('Element');
        });

        it('is left out when the badge shows the whole label', async () => {
            const { root } = await renderAndWait(<limel-badge label={5} />);

            expect(getTooltip(root)).toBeNull();
        });

        it('is not a `title`, which is not announced reliably', async () => {
            const { root } = await renderAndWait(<limel-badge label={9951} />);

            expect(root.hasAttribute('title')).toBe(false);
        });
    });

    describe('inside a button', () => {
        async function renderButtonWithBadge() {
            const onClick = vi.fn();
            const { root } = await renderAndWait(
                <button type="button" onClick={onClick}>
                    Inbox
                    <limel-badge label={9951} />
                </button>
            );
            const badge = root.querySelector('limel-badge');

            return {
                onClick,
                badge,
                visibleLabel: badge.shadowRoot.querySelector('span'),
            };
        }

        const isTooltipShown = (badge: HTMLLimelBadgeElement) =>
            !!badge.shadowRoot
                .querySelector('limel-tooltip')
                .shadowRoot.querySelector('limel-portal').visible;

        it('opens the tooltip when the badge is hovered', async () => {
            const { badge, visibleLabel } = await renderButtonWithBadge();

            await userEvent.hover(visibleLabel);

            await vi.waitFor(() => {
                expect(isTooltipShown(badge)).toBe(true);
            });
        });

        it('lets the click through to the button, also while the tooltip is open', async () => {
            const { onClick, badge, visibleLabel } =
                await renderButtonWithBadge();
            await userEvent.hover(visibleLabel);
            await vi.waitFor(() => {
                expect(isTooltipShown(badge)).toBe(true);
            });

            await userEvent.click(visibleLabel);

            expect(onClick).toHaveBeenCalledTimes(1);
        });

        it('does not take the focus when tabbing', async () => {
            const { badge } = await renderButtonWithBadge();

            await userEvent.tab();
            const button = document.activeElement;
            expect(button.tagName).toBe('BUTTON');

            await userEvent.tab();
            expect(document.activeElement).not.toBe(badge);
            expect(document.activeElement).not.toBe(button);
        });
    });
});
