import { render, h } from '@stencil/vitest';
import { userEvent } from 'vitest/browser';

const TILT = '--limel-3d-hover-effect-rotate3d';

const moveMouse = () => {
    document.dispatchEvent(
        new MouseEvent('mousemove', { clientX: 20, clientY: 30 })
    );
};

describe('limel-shortcut', () => {
    describe('with a label', () => {
        let root: HTMLElement;
        let waitForChanges: () => Promise<void>;
        let setProps: (props: Record<string, any>) => Promise<void>;

        beforeEach(async () => {
            const result = await render(
                <limel-shortcut
                    label="iSpiffy"
                    link={{ href: '#' }}
                ></limel-shortcut>
            );
            root = result.root;
            waitForChanges = result.waitForChanges;
            setProps = result.setProps;
            await waitForChanges();
        });

        it('displays the correct label', () => {
            const label = root.shadowRoot!.querySelector('span');
            expect(label.textContent).toEqual('iSpiffy');
        });

        it('includes the label in `aria-label`', () => {
            const link = root.shadowRoot!.querySelector('a');
            expect(link.getAttribute('aria-label')).toEqual('iSpiffy');
        });

        describe('when changing the label', () => {
            beforeEach(async () => {
                await setProps({ label: 'imTired' });
                await waitForChanges();
            });

            it('displays the new label', () => {
                const label = root.shadowRoot!.querySelector('span');
                expect(label.textContent).toEqual('imTired');
            });

            it('updates `aria-label`', () => {
                const link = root.shadowRoot!.querySelector('a');
                expect(link.getAttribute('aria-label')).toEqual('imTired');
            });
        });
    });

    describe('with `link` `title`', () => {
        let root: HTMLElement;
        let waitForChanges: () => Promise<void>;
        let setProps: (props: Record<string, any>) => Promise<void>;

        beforeEach(async () => {
            const result = await render(
                <limel-shortcut
                    link={{ href: '#', title: 'Open the iSpiffy app' }}
                ></limel-shortcut>
            );
            root = result.root;
            waitForChanges = result.waitForChanges;
            setProps = result.setProps;
            await waitForChanges();
        });

        it('shows the `title` in a tooltip', () => {
            const tooltip = root.shadowRoot!.querySelector('limel-tooltip');
            expect(tooltip.getAttribute('label')).toEqual(
                'Open the iSpiffy app'
            );
        });

        it('does not also set a native `title` on the `link`', () => {
            const link = root.shadowRoot!.querySelector('a');
            expect(link.hasAttribute('title')).toBe(false);
        });

        it('includes the `title` in `aria-label`', () => {
            const link = root.shadowRoot!.querySelector('a');
            expect(link.getAttribute('aria-label')).toEqual(
                'Open the iSpiffy app'
            );
        });

        describe('when changing the `link` `title`', () => {
            beforeEach(async () => {
                await setProps({
                    link: { href: '#', title: 'I need a cup of tea' },
                });
                await waitForChanges();
            });

            it('shows the new `title` in the tooltip', () => {
                const tooltip = root.shadowRoot!.querySelector('limel-tooltip');
                expect(tooltip.getAttribute('label')).toEqual(
                    'I need a cup of tea'
                );
            });

            it('updates `aria-label`', () => {
                const link = root.shadowRoot!.querySelector('a');
                expect(link.getAttribute('aria-label')).toEqual(
                    'I need a cup of tea'
                );
            });
        });
    });

    describe('with a label and a `link` `title`', () => {
        let root: HTMLElement;
        let waitForChanges: () => Promise<void>;
        let setProps: (props: Record<string, any>) => Promise<void>;

        beforeEach(async () => {
            const result = await render(
                <limel-shortcut
                    label="iSpiffy"
                    link={{ href: '#', title: 'Open the iSpiffy app' }}
                ></limel-shortcut>
            );
            root = result.root;
            waitForChanges = result.waitForChanges;
            setProps = result.setProps;
            await waitForChanges();
        });

        it('displays the correct `label`', () => {
            const label = root.shadowRoot!.querySelector('span');
            expect(label.textContent).toEqual('iSpiffy');
        });

        it('uses both the `label` and the `link` `title` to construct the `aria-label`', () => {
            const link = root.shadowRoot!.querySelector('a');
            expect(link.getAttribute('aria-label')).toEqual(
                'iSpiffy. Open the iSpiffy app'
            );
        });

        describe('when changing the `label`', () => {
            beforeEach(async () => {
                await setProps({ label: 'imTired' });
                await waitForChanges();
            });

            it('updates `aria-label`', () => {
                const link = root.shadowRoot!.querySelector('a');
                expect(link.getAttribute('aria-label')).toEqual(
                    'imTired. Open the iSpiffy app'
                );
            });
        });

        describe('when changing the `link` `title`', () => {
            beforeEach(async () => {
                await setProps({
                    link: { href: '#', title: 'I need a cup of tea' },
                });
                await waitForChanges();
            });

            it('updates `aria-label`', () => {
                const link = root.shadowRoot!.querySelector('a');
                expect(link.getAttribute('aria-label')).toEqual(
                    'iSpiffy. I need a cup of tea'
                );
            });
        });
    });

    describe('with a value for badge', () => {
        let root: HTMLElement;
        let waitForChanges: () => Promise<void>;
        let setProps: (props: Record<string, any>) => Promise<void>;

        beforeEach(async () => {
            const result = await render(
                <limel-shortcut badge="NEW"></limel-shortcut>
            );
            root = result.root;
            waitForChanges = result.waitForChanges;
            setProps = result.setProps;
            await waitForChanges();
        });

        it('displays a badge with the correct value', () => {
            const badge = root.shadowRoot!.querySelector('limel-badge');
            expect(badge.getAttribute('label')).toEqual('NEW');
        });

        describe('when changing the badge value', () => {
            beforeEach(async () => {
                await setProps({ badge: '3' });
                await waitForChanges();
            });

            it('displays the new badge value', () => {
                const badge = root.shadowRoot!.querySelector('limel-badge');
                expect(badge.getAttribute('label')).toEqual('3');
            });
        });
    });

    describe('when disabled and a link is supplied', () => {
        let root: HTMLElement;

        beforeEach(async () => {
            const result = await render(
                <limel-shortcut
                    label="iSpiffy"
                    badge="3"
                    disabled={true}
                    link={{ href: 'https://example.com' }}
                ></limel-shortcut>
            );
            root = result.root;
            await result.waitForChanges();
        });

        it('is not a followable link', () => {
            const link = root.shadowRoot!.querySelector('a');
            expect(link.hasAttribute('href')).toBe(false);
        });

        it('is announced as an unavailable link', () => {
            const link = root.shadowRoot!.querySelector('a');
            expect(link.getAttribute('role')).toEqual('link');
            expect(link.getAttribute('aria-disabled')).toEqual('true');
        });

        it('cannot be reached with the keyboard', () => {
            const link = root.shadowRoot!.querySelector('a');
            expect(link.hasAttribute('tabindex')).toBe(false);
        });

        it.each([['a'], ['span'], ['limel-badge']])(
            'does not pass a click on the %s to the host',
            (selector) => {
                let clicks = 0;
                root.addEventListener('click', () => clicks++);

                root.shadowRoot!.querySelector(selector).dispatchEvent(
                    new MouseEvent('click', { bubbles: true, composed: true })
                );

                expect(clicks).toBe(0);
            }
        );

        it('does not pass a click that a user makes on the badge to the host', async () => {
            let clicks = 0;
            root.addEventListener('click', () => clicks++);

            await userEvent.click(
                root.shadowRoot!.querySelector('limel-badge')
            );

            expect(clicks).toBe(0);
        });
    });

    describe('the space around the tile', () => {
        const getElementInTheCorner = async (props: Record<string, any>) => {
            const { root, waitForChanges } = await render(
                <limel-shortcut
                    label="iSpiffy"
                    link={{ href: '#' }}
                    {...props}
                ></limel-shortcut>
            );
            root.style.width = '5rem';
            root.style.height = '6rem';
            await waitForChanges();

            const { left, top } = root.getBoundingClientRect();

            return {
                root,
                hit: document.elementFromPoint(left + 1, top + 1),
            };
        };

        it('is part of the shortcut when it is not disabled', async () => {
            const { root, hit } = await getElementInTheCorner({});

            expect(hit).toBe(root);
        });

        it('is not hit when it is disabled, so clicks do not reach the host', async () => {
            const { root, hit } = await getElementInTheCorner({
                disabled: true,
            });

            expect(hit).not.toBe(root);
        });
    });

    describe('when not disabled and a link is supplied', () => {
        it('is a link that can be reached with the keyboard', async () => {
            const { root, waitForChanges } = await render(
                <limel-shortcut
                    label="iSpiffy"
                    link={{ href: 'https://example.com' }}
                ></limel-shortcut>
            );
            await waitForChanges();

            const link = root.shadowRoot!.querySelector('a');
            expect(link.getAttribute('href')).toEqual('https://example.com');
            expect(link.hasAttribute('role')).toBe(false);
        });

        it('passes a click on to the host', async () => {
            const { root, waitForChanges } = await render(
                <limel-shortcut
                    label="iSpiffy"
                    link={{ href: '#' }}
                ></limel-shortcut>
            );
            await waitForChanges();
            let clicks = 0;
            root.addEventListener('click', () => clicks++);

            root.shadowRoot!.querySelector('a').dispatchEvent(
                new MouseEvent('click', { bubbles: true, composed: true })
            );

            expect(clicks).toBe(1);
        });
    });

    describe('when the href of the link can run a script', () => {
        afterEach(() => {
            vi.restoreAllMocks();
        });

        it.each([
            ['javascript:alert(1)'],
            [' JavaScript:alert(1)'],
            ['data:text/html,x'],
        ])('is not a link for %j', async (href) => {
            vi.spyOn(console, 'warn').mockImplementation(() => {});
            const { root, waitForChanges } = await render(
                <limel-shortcut
                    label="iSpiffy"
                    link={{ href }}
                ></limel-shortcut>
            );
            await waitForChanges();

            const link = root.shadowRoot!.querySelector('a');
            expect(link.hasAttribute('href')).toBe(false);
        });

        it('warns once about it', async () => {
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
            const { waitForChanges } = await render(
                <limel-shortcut
                    label="iSpiffy"
                    link={{ href: 'javascript:alert(1)' }}
                ></limel-shortcut>
            );
            await waitForChanges();

            expect(warn).toHaveBeenCalledTimes(1);
        });

        it('names the shortcut in the warning', async () => {
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
            const { root, waitForChanges } = await render(
                <limel-shortcut
                    label="iSpiffy"
                    link={{ href: 'javascript:alert(1)' }}
                ></limel-shortcut>
            );
            await waitForChanges();

            expect(warn.mock.calls[0][1]).toBe(root);
        });

        it('is a link again when the href is replaced by a safe one', async () => {
            vi.spyOn(console, 'warn').mockImplementation(() => {});
            const { root, setProps, waitForChanges } = await render(
                <limel-shortcut
                    label="iSpiffy"
                    link={{ href: 'javascript:alert(1)' }}
                ></limel-shortcut>
            );
            await waitForChanges();

            await setProps({ link: { href: 'https://example.com' } });
            await waitForChanges();

            const link = root.shadowRoot!.querySelector('a');
            expect(link.getAttribute('href')).toEqual('https://example.com');
        });
    });

    describe('interactivity', () => {
        const getState = async (props: Record<string, any>) => {
            const { root, waitForChanges } = await render(
                <limel-shortcut label="iSpiffy" {...props}></limel-shortcut>
            );
            await waitForChanges();
            const link = root.shadowRoot!.querySelector('a');

            return {
                cursor: getComputedStyle(link).cursor,
                hasGlow: !!root.shadowRoot!.querySelector(
                    'limel-3d-hover-effect-glow'
                ),
            };
        };

        it('invites a click when there is a link', async () => {
            const { cursor, hasGlow } = await getState({
                link: { href: 'https://example.com' },
            });

            expect(cursor).toEqual('pointer');
            expect(hasGlow).toBe(true);
        });

        it('does not invite a click when there is no link', async () => {
            const { cursor, hasGlow } = await getState({});

            expect(cursor).not.toEqual('pointer');
            expect(hasGlow).toBe(false);
        });

        it('shows that it is not allowed to click when disabled', async () => {
            const { cursor, hasGlow } = await getState({
                disabled: true,
                link: { href: 'https://example.com' },
            });

            expect(cursor).toEqual('not-allowed');
            expect(hasGlow).toBe(false);
        });
    });

    describe('with a label, a `link` `title` and a badge', () => {
        it('includes all of them in `aria-label`', async () => {
            const { root, waitForChanges } = await render(
                <limel-shortcut
                    label="iSpiffy"
                    badge={3}
                    link={{ href: '#', title: 'Open the iSpiffy app' }}
                ></limel-shortcut>
            );
            await waitForChanges();

            const link = root.shadowRoot!.querySelector('a');
            expect(link.getAttribute('aria-label')).toEqual(
                'iSpiffy. Open the iSpiffy app. 3'
            );
        });

        it('reads what the badge counts, after the badge', async () => {
            const { root, waitForChanges } = await render(
                <limel-shortcut
                    label="iSpiffy"
                    badge={{ label: 3, description: 'new messages' }}
                    link={{ href: '#' }}
                ></limel-shortcut>
            );
            await waitForChanges();

            const link = root.shadowRoot!.querySelector('a');
            expect(link.getAttribute('aria-label')).toEqual(
                'iSpiffy. 3 new messages'
            );
        });

        it('does not read a badge that is not shown', async () => {
            const { root, waitForChanges } = await render(
                <limel-shortcut
                    label="iSpiffy"
                    badge={0}
                    link={{ href: '#' }}
                ></limel-shortcut>
            );
            await waitForChanges();

            const link = root.shadowRoot!.querySelector('a');
            expect(link.getAttribute('aria-label')).toEqual('iSpiffy');
        });

        it('does not read the badge a second time', async () => {
            const { root, waitForChanges } = await render(
                <limel-shortcut
                    label="iSpiffy"
                    badge={3}
                    link={{ href: '#' }}
                ></limel-shortcut>
            );
            await waitForChanges();

            const badge = root.shadowRoot!.querySelector('limel-badge');
            expect(badge.getAttribute('aria-hidden')).toEqual('true');
        });

        it('has no `aria-label` when it has none of them', async () => {
            const { root, waitForChanges } = await render(
                <limel-shortcut link={{ href: '#' }}></limel-shortcut>
            );
            await waitForChanges();

            const link = root.shadowRoot!.querySelector('a');
            expect(link.hasAttribute('aria-label')).toBe(false);
        });
    });

    describe('without a link', () => {
        it('keeps the label and the badge readable, because nothing names the tile', async () => {
            const { root, waitForChanges } = await render(
                <limel-shortcut label="iSpiffy" badge={3}></limel-shortcut>
            );
            await waitForChanges();

            const shadowRoot = root.shadowRoot!;
            expect(
                shadowRoot.querySelector('a').hasAttribute('aria-label')
            ).toBe(false);
            expect(
                shadowRoot.querySelector('span').hasAttribute('aria-hidden')
            ).toBe(false);
            expect(
                shadowRoot
                    .querySelector('limel-badge')
                    .hasAttribute('aria-hidden')
            ).toBe(false);
        });
    });

    describe('tooltip', () => {
        const getTooltip = async (props: Record<string, any>) => {
            const { root, waitForChanges } = await render(
                <limel-shortcut {...props}></limel-shortcut>
            );
            await waitForChanges();

            return {
                anchor: root.shadowRoot!.querySelector('a'),
                tooltip: root.shadowRoot!.querySelector('limel-tooltip'),
            };
        };

        it('describes the link', async () => {
            const { anchor, tooltip } = await getTooltip({
                label: 'iSpiffy',
            });

            expect(tooltip.getAttribute('element-id')).toEqual(anchor.id);
        });

        it('shows the label, and the `link` `title` as helper text', async () => {
            const { tooltip } = await getTooltip({
                label: 'iSpiffy',
                link: { href: '#', title: 'Open the iSpiffy app' },
            });

            expect(tooltip.getAttribute('label')).toEqual('iSpiffy');
            expect(tooltip.getAttribute('helper-label')).toEqual(
                'Open the iSpiffy app'
            );
        });

        it('shows the `link` `title` when there is no label', async () => {
            const { tooltip } = await getTooltip({
                link: { href: '#', title: 'Open the iSpiffy app' },
            });

            expect(tooltip.getAttribute('label')).toEqual(
                'Open the iSpiffy app'
            );
            expect(tooltip.hasAttribute('helper-label')).toBe(false);
        });

        it('is there even when the label is not truncated', async () => {
            const { tooltip } = await getTooltip({ label: 'Hi' });

            expect(tooltip.getAttribute('label')).toEqual('Hi');
        });

        it('does not make a screen reader read the name again as the description', async () => {
            const { anchor } = await getTooltip({
                label: 'iSpiffy',
                badge: 3,
                link: { href: '#', title: 'Open the iSpiffy app' },
            });

            expect(anchor.hasAttribute('aria-description')).toBe(false);
        });

        it('is not there when there is neither a label nor a `title`', async () => {
            const { tooltip } = await getTooltip({});

            expect(tooltip).toBeNull();
        });
    });

    describe('when clickable and there is no link', () => {
        let root: HTMLElement;
        let link: HTMLAnchorElement;
        let clicks: number;

        const renderShortcut = async (props: Record<string, any> = {}) => {
            const result = await render(
                <limel-shortcut
                    label="iSpiffy"
                    badge={3}
                    clickable={true}
                    {...props}
                ></limel-shortcut>
            );
            root = result.root;
            await result.waitForChanges();
            link = root.shadowRoot!.querySelector('a');
            clicks = 0;
            root.addEventListener('click', () => clicks++);
        };

        const press = (key: string) =>
            link.dispatchEvent(
                new KeyboardEvent('keydown', {
                    key,
                    bubbles: true,
                    composed: true,
                    cancelable: true,
                })
            );

        it('is announced as a button, and can be reached with the keyboard', async () => {
            await renderShortcut();

            expect(link.getAttribute('role')).toEqual('button');
            expect(link.getAttribute('tabindex')).toEqual('0');
            expect(link.hasAttribute('href')).toBe(false);
        });

        it('is named like a link', async () => {
            await renderShortcut();

            expect(link.getAttribute('aria-label')).toEqual('iSpiffy. 3');
            expect(
                root
                    .shadowRoot!.querySelector('span')
                    .getAttribute('aria-hidden')
            ).toEqual('true');
        });

        it('looks clickable', async () => {
            await renderShortcut();

            expect(getComputedStyle(link).cursor).toEqual('pointer');
            expect(
                root.shadowRoot!.querySelector('limel-3d-hover-effect-glow')
            ).not.toBeNull();
        });

        it.each([['Enter'], [' ']])('is clicked by %j', async (key) => {
            await renderShortcut();

            press(key);

            expect(clicks).toBe(1);
        });

        it('is not clicked by other keys', async () => {
            await renderShortcut();

            press('a');

            expect(clicks).toBe(0);
        });

        it('tilts when hovered', async () => {
            await renderShortcut();

            root.dispatchEvent(new MouseEvent('mouseenter'));
            moveMouse();

            expect(root.style.getPropertyValue(TILT)).not.toBe('');
        });

        it('is treated as a button when the href of the link can run a script', async () => {
            vi.spyOn(console, 'warn').mockImplementation(() => {});
            await renderShortcut({ link: { href: 'javascript:alert(1)' } });
            vi.restoreAllMocks();

            expect(link.getAttribute('role')).toEqual('button');
            expect(link.hasAttribute('href')).toBe(false);
        });

        describe('and a link is supplied', () => {
            it('stays a link, and is not announced as a button', async () => {
                await renderShortcut({
                    link: { href: 'https://example.com' },
                });

                expect(link.getAttribute('href')).toEqual(
                    'https://example.com'
                );
                expect(link.hasAttribute('role')).toBe(false);
            });

            it('does not click on a key press', async () => {
                await renderShortcut({
                    link: { href: 'https://example.com' },
                });

                press('Enter');

                expect(clicks).toBe(0);
            });
        });

        describe('and the shortcut is disabled', () => {
            beforeEach(async () => {
                await renderShortcut({ disabled: true });
            });

            it.each([['Enter'], [' ']])('is not clicked by %j', (key) => {
                press(key);

                expect(clicks).toBe(0);
            });

            it('is announced as a disabled button, that cannot be reached with the keyboard', () => {
                expect(link.getAttribute('role')).toEqual('button');
                expect(link.getAttribute('aria-disabled')).toEqual('true');
                expect(link.hasAttribute('tabindex')).toBe(false);
            });

            it('does not look clickable', () => {
                expect(getComputedStyle(link).cursor).toEqual('not-allowed');
                expect(
                    root.shadowRoot!.querySelector('limel-3d-hover-effect-glow')
                ).toBeNull();
            });

            it('does not pass on a click', () => {
                link.dispatchEvent(
                    new MouseEvent('click', { bubbles: true, composed: true })
                );

                expect(clicks).toBe(0);
            });
        });
    });

    describe('when not clickable and there is no link', () => {
        it('is not a button, and cannot be reached with the keyboard', async () => {
            const { root, waitForChanges } = await render(
                <limel-shortcut label="iSpiffy"></limel-shortcut>
            );
            await waitForChanges();

            const link = root.shadowRoot!.querySelector('a');
            expect(link.hasAttribute('role')).toBe(false);
            expect(link.hasAttribute('tabindex')).toBe(false);
        });
    });

    describe('when hovered', () => {
        const hoverAndMoveMouse = async (props: Record<string, any>) => {
            const { root, waitForChanges } = await render(
                <limel-shortcut label="iSpiffy" {...props}></limel-shortcut>
            );
            await waitForChanges();

            root.dispatchEvent(new MouseEvent('mouseenter'));
            moveMouse();

            return root.style.getPropertyValue(TILT);
        };

        it('tilts when there is a link', async () => {
            expect(await hoverAndMoveMouse({ link: { href: '#' } })).not.toBe(
                ''
            );
        });

        it('does not tilt when there is no link', async () => {
            expect(await hoverAndMoveMouse({})).toBe('');
        });

        it('does not tilt when disabled', async () => {
            expect(
                await hoverAndMoveMouse({
                    disabled: true,
                    link: { href: '#' },
                })
            ).toBe('');
        });
    });

    describe('without a link, the tile', () => {
        it('has an edge of its own, because it has no shadow', async () => {
            const { root, waitForChanges } = await render(
                <limel-shortcut label="iSpiffy"></limel-shortcut>
            );
            root.style.setProperty('--contrast-800', '128, 128, 128');
            await waitForChanges();

            const link = root.shadowRoot!.querySelector('a');
            expect(getComputedStyle(link).borderTopWidth).toEqual('1px');
        });

        it('has no border when it is a link', async () => {
            const { root, waitForChanges } = await render(
                <limel-shortcut
                    label="iSpiffy"
                    link={{ href: '#' }}
                ></limel-shortcut>
            );
            await waitForChanges();

            const link = root.shadowRoot!.querySelector('a');
            expect(getComputedStyle(link).borderTopWidth).toEqual('0px');
        });
    });

    describe('when the shortcut is removed while it is still hovered', () => {
        // `mouseleave` never fires in this case, so the 3d tilt effect's
        // `document` level `mousemove` listener has to be removed by the
        // shortcut's `disconnectedCallback` instead.
        it('stops tilting', async () => {
            const { root, waitForChanges, unmount } = await render(
                <limel-shortcut
                    label="iSpiffy"
                    link={{ href: '#' }}
                ></limel-shortcut>
            );
            await waitForChanges();

            root.dispatchEvent(new MouseEvent('mouseenter'));
            moveMouse();

            expect(root.style.getPropertyValue(TILT)).not.toBe('');

            unmount();
            moveMouse();

            expect(root.style.getPropertyValue(TILT)).toBe('');
        });
    });
});
