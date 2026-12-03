import { render, h } from '@stencil/vitest';

async function renderBadge(badge: ReturnType<typeof h>) {
    const { root, waitForChanges } = await render(badge);
    await waitForChanges();

    return root;
}

describe('limel-badge', () => {
    it('puts the full number in the text for assistive technology', async () => {
        const badge = await renderBadge(<limel-badge label={1234} />);

        expect(badge.shadowRoot.querySelector('p')).toHaveTextContent('1234');
    });

    it('hides the visible label from assistive technology', async () => {
        const badge = await renderBadge(<limel-badge label={1234} />);
        const visible = badge.shadowRoot.querySelector('span');

        expect(visible).toHaveTextContent('1.2k');
        expect(visible).toHaveAttribute('aria-hidden', 'true');
    });

    it('keeps a zero', async () => {
        const badge = await renderBadge(<limel-badge label={0} />);

        expect(badge.shadowRoot.querySelector('p')).toHaveTextContent('0');
    });

    it('treats a null label as no label', async () => {
        const badge = await renderBadge(<limel-badge label={null} />);

        expect(badge.shadowRoot.querySelector('p')).toBeNull();
    });

    it('adds nothing for a dot', async () => {
        const badge = await renderBadge(<limel-badge />);

        expect(badge.shadowRoot.querySelector('p')).toBeNull();
        expect(badge.shadowRoot.querySelector('limel-tooltip')).toBeNull();
    });

    it('does not set a title', async () => {
        const badge = await renderBadge(<limel-badge label={9951} />);

        expect(badge).not.toHaveAttribute('title');
    });
});
