import { render, h } from '@stencil/vitest';

async function renderBadge(badge: ReturnType<typeof h>) {
    const { root, waitForChanges } = await render(badge);
    await waitForChanges();

    return root;
}

const getAccessibleText = (badge: HTMLElement) =>
    badge.shadowRoot.querySelector('p')?.textContent;

describe('limel-badge', () => {
    it('puts the full number and the description in the text for assistive technology', async () => {
        const badge = await renderBadge(
            <limel-badge label={1234} description="unread emails" />
        );

        expect(getAccessibleText(badge)).toBe('1234 unread emails');
    });

    it('hides the visible label from assistive technology', async () => {
        const badge = await renderBadge(
            <limel-badge label={1234} description="unread emails" />
        );
        const visible = badge.shadowRoot.querySelector('span');

        expect(visible).toHaveTextContent('1.2k');
        expect(visible).toHaveAttribute('aria-hidden', 'true');
    });

    it('describes a badge without a label', async () => {
        const badge = await renderBadge(
            <limel-badge description="New activity" />
        );

        expect(getAccessibleText(badge)).toBe('New activity');
    });

    it('treats a null label as no label', async () => {
        const badge = await renderBadge(
            <limel-badge label={null} description="New activity" />
        );

        expect(getAccessibleText(badge)).toBe('New activity');
    });

    it('adds nothing for a dot without a description', async () => {
        const badge = await renderBadge(<limel-badge />);

        expect(badge.shadowRoot.querySelector('p')).toBeNull();
        expect(badge.shadowRoot.querySelector('limel-tooltip')).toBeNull();
    });

    it('keeps a zero', async () => {
        const badge = await renderBadge(
            <limel-badge label={0} description="unread emails" />
        );

        expect(getAccessibleText(badge)).toBe('0 unread emails');
    });

    it('does not set a title', async () => {
        const badge = await renderBadge(<limel-badge label={9951} />);

        expect(badge).not.toHaveAttribute('title');
    });
});
