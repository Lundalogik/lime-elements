import { render, h } from '@stencil/vitest';
import { getAccessibleNames } from '../../util/test/accessibility-tree';
import { Badge } from '../../global/shared-types/badge.types';
import { Tab } from '../tab-bar/tab.types';
import { DockItem } from '../dock/dock.types';

const badge: Badge = {
    label: 1234,
    description: 'unread emails',
    color: 'rgb(10, 20, 30)',
    backgroundColor: 'rgb(200, 210, 220)',
};

async function renderAndWait(element: ReturnType<typeof h>) {
    const result = await render(element);
    await result.waitForChanges();

    return result;
}

const colorsOf = (limelBadge: HTMLLimelBadgeElement) => {
    const style = getComputedStyle(limelBadge.shadowRoot.querySelector('span'));

    return [style.color, style.backgroundColor];
};

const colored = ['rgb(10, 20, 30)', 'rgb(200, 210, 220)'];

describe('a component that shows a limel-badge', () => {
    describe('limel-tab-bar', () => {
        const tabs = (value: Tab['badge']) => [
            { id: 1, text: 'Inbox', active: true, badge: value },
        ];

        it('reads the description as a part of the name of the tab', async () => {
            await renderAndWait(<limel-tab-bar tabs={tabs(badge)} />);

            expect(await getAccessibleNames('tab')).toEqual([
                'Inbox 1234 unread emails',
            ]);
        });

        it('gives the badge its colors', async () => {
            const { root } = await renderAndWait(
                <limel-tab-bar tabs={tabs(badge)} />
            );

            expect(
                colorsOf(root.shadowRoot.querySelector('limel-badge'))
            ).toEqual(colored);
        });

        it('limits the width of the badge', async () => {
            const { root } = await renderAndWait(
                <limel-tab-bar tabs={tabs({ label: 5, maxWidth: '10rem' })} />
            );
            const span = root.shadowRoot
                .querySelector('limel-badge')
                .shadowRoot.querySelector('span');

            expect(getComputedStyle(span).maxWidth).toBe('160px');
        });

        it('shows a badge that is a number as before', async () => {
            await renderAndWait(<limel-tab-bar tabs={tabs(5)} />);

            expect(await getAccessibleNames('tab')).toEqual(['Inbox 5']);
        });

        it('shows no badge for a count of zero, also when it is a Badge', async () => {
            const { root } = await renderAndWait(
                <limel-tab-bar
                    tabs={tabs({ label: 0, description: 'unread emails' })}
                />
            );

            expect(root.shadowRoot.querySelector('limel-badge')).toBeNull();
        });
    });

    describe('limel-chip', () => {
        it('reads the description as a part of the name of the chip', async () => {
            await renderAndWait(<limel-chip text="Batman" badge={badge} />);

            expect(await getAccessibleNames('button')).toEqual([
                'Batman 1234 unread emails',
            ]);
        });

        it('gives the badge its colors', async () => {
            const { root } = await renderAndWait(
                <limel-chip text="Batman" badge={badge} />
            );

            expect(
                colorsOf(root.shadowRoot.querySelector('limel-badge'))
            ).toEqual(colored);
        });

        it('shows a badge that is a string as before', async () => {
            await renderAndWait(<limel-chip text="Batman" badge="New" />);

            expect(await getAccessibleNames('button')).toEqual(['Batman New']);
        });

        it('shows no badge for a count of zero, also when it is a Badge', async () => {
            const { root } = await renderAndWait(
                <limel-chip
                    text="Batman"
                    badge={{ label: 0, description: 'unread emails' }}
                />
            );

            expect(root.shadowRoot.querySelector('limel-badge')).toBeNull();
        });

        it('does not keep the attribute of an earlier badge that was a number', async () => {
            const { root, waitForChanges } = await renderAndWait(
                <limel-chip text="Batman" badge={5} />
            );

            (root as any).badge = { label: 5, description: 'unread emails' };
            await waitForChanges();

            expect(root.hasAttribute('badge')).toBe(false);
        });
    });

    describe('limel-chip-set', () => {
        it('passes the whole badge of a chip on to the chip', async () => {
            const { root } = await renderAndWait(
                <limel-chip-set
                    value={[{ id: 1, text: 'Batman', badge: badge }]}
                />
            );
            const chip = root.shadowRoot.querySelector('limel-chip');

            expect(
                colorsOf(chip.shadowRoot.querySelector('limel-badge'))
            ).toEqual(colored);
        });
    });

    describe('limel-shortcut', () => {
        it('reads the description as a part of the name of a shortcut that has no label', async () => {
            await renderAndWait(
                <limel-shortcut badge={badge} link={{ href: '#inbox' }} />
            );

            expect(await getAccessibleNames('link')).toEqual([
                '1234 unread emails',
            ]);
        });

        it('gives the badge its colors', async () => {
            const { root } = await renderAndWait(
                <limel-shortcut badge={badge} link={{ href: '#inbox' }} />
            );

            expect(
                colorsOf(root.shadowRoot.querySelector('limel-badge'))
            ).toEqual(colored);
        });

        it('names a shortcut that has a count of zero by its label alone', async () => {
            const { root } = await renderAndWait(
                <limel-shortcut
                    label="Inbox"
                    badge={{ label: 0, description: 'unread emails' }}
                    link={{ href: '#inbox' }}
                />
            );

            expect(root.shadowRoot.querySelector('limel-badge')).toBeNull();
            expect(await getAccessibleNames('link')).toEqual(['Inbox']);
        });

        it('does not keep the attribute of an earlier badge that was a number', async () => {
            const { root, waitForChanges } = await renderAndWait(
                <limel-shortcut
                    label="Inbox"
                    link={{ href: '#inbox' }}
                    badge={5}
                />
            );

            (root as any).badge = { label: 5, description: 'unread emails' };
            await waitForChanges();

            expect(root.hasAttribute('badge')).toBe(false);
        });
    });

    describe('limel-info-tile', () => {
        it('reads the description of the badge', async () => {
            await renderAndWait(
                <limel-info-tile label="Messages" value={7} badge={badge} />
            );

            expect(await getAccessibleNames('StaticText')).toContain(
                '1234 unread emails'
            );
        });

        it('adds the badge to the name of a tile that is a link', async () => {
            await renderAndWait(
                <limel-info-tile
                    label="Messages"
                    value={7}
                    badge={badge}
                    link={{ href: '#' }}
                />
            );

            const [name] = await getAccessibleNames('link');
            expect(name).toContain('1234 unread emails');
            expect(await getAccessibleNames('StaticText')).not.toContain(
                '1234 unread emails'
            );
        });

        it('adds the badge to the name of a tile that is a button', async () => {
            await renderAndWait(
                <limel-info-tile
                    label="Messages"
                    value={7}
                    badge={badge}
                    clickable={true}
                />
            );

            const [name] = await getAccessibleNames('button');
            expect(name).toContain('1234 unread emails');
        });

        it('leaves a badge that is not shown out of the name of a link', async () => {
            await renderAndWait(
                <limel-info-tile
                    label="Messages"
                    value={7}
                    badge={{ label: 0, description: 'unread emails' }}
                    link={{ href: '#' }}
                />
            );

            const [name] = await getAccessibleNames('link');
            expect(name).not.toContain('unread emails');
        });

        it('gives the badge its colors', async () => {
            const { root } = await renderAndWait(
                <limel-info-tile label="Messages" value={7} badge={badge} />
            );

            expect(
                colorsOf(root.shadowRoot.querySelector('limel-badge'))
            ).toEqual(colored);
        });

        it('shows no badge for a count of zero, also when it is a Badge', async () => {
            const { root } = await renderAndWait(
                <limel-info-tile
                    label="Messages"
                    value={7}
                    badge={{ label: 0, description: 'unread emails' }}
                />
            );

            expect(root.shadowRoot.querySelector('limel-badge')).toBeNull();
        });

        it('does not keep the attribute of an earlier badge that was a number', async () => {
            const { root, waitForChanges } = await renderAndWait(
                <limel-info-tile label="Messages" value={7} badge={5} />
            );

            (root as any).badge = { label: 5, description: 'unread emails' };
            await waitForChanges();

            expect(root.hasAttribute('badge')).toBe(false);
        });
    });

    describe('limel-dock-button', () => {
        const item: DockItem = {
            id: 'inbox',
            label: 'Inbox',
            icon: 'inbox',
            badge: badge,
        };

        it.each([
            ['collapsed', false],
            ['expanded', true],
        ])(
            'reads the description as a part of the name when %s',
            async (_, expanded) => {
                await renderAndWait(
                    <limel-dock-button item={item} expanded={expanded} />
                );

                expect(await getAccessibleNames('button')).toEqual([
                    'Inbox 1234 unread emails',
                ]);
            }
        );

        it('gives the badge its colors', async () => {
            const { root } = await renderAndWait(
                <limel-dock-button item={item} expanded={true} />
            );

            expect(colorsOf(root.querySelector('limel-badge'))).toEqual(
                colored
            );
        });
    });

    describe('limel-menu-item-meta', () => {
        it('reads the description of the badge', async () => {
            await renderAndWait(<limel-menu-item-meta badge={badge} />);

            expect(await getAccessibleNames('StaticText')).toEqual([
                '1234 unread emails',
            ]);
        });

        it('gives the badge its colors', async () => {
            const { root } = await renderAndWait(
                <limel-menu-item-meta badge={badge} />
            );

            expect(
                colorsOf(root.shadowRoot.querySelector('limel-badge'))
            ).toEqual(colored);
        });

        it('shows a number as it is, without abbreviating it', async () => {
            const { root } = await renderAndWait(
                <limel-menu-item-meta badge={1234} />
            );

            expect(root.shadowRoot.querySelector('limel-badge').label).toBe(
                '1234'
            );
        });
    });

    describe('limel-menu-list', () => {
        it('passes the whole badge of an item on to the badge', async () => {
            const { root } = await renderAndWait(
                <limel-menu-list items={[{ text: 'Inbox', badge: badge }]} />
            );
            const meta = root.shadowRoot.querySelector('limel-menu-item-meta');

            expect(
                colorsOf(meta.shadowRoot.querySelector('limel-badge'))
            ).toEqual(colored);
        });
    });

    describe('limel-button-group', () => {
        const buttons = [
            { id: '1', title: 'Inbox', badge: badge },
            { id: '2', title: 'Sent' },
        ];

        it('reads the description as a part of the name of the button', async () => {
            await renderAndWait(<limel-button-group value={buttons} />);

            expect(await getAccessibleNames('radio')).toEqual([
                'Inbox 1234 unread emails',
                'Sent',
            ]);
        });

        it('gives the badge its colors', async () => {
            const { root } = await renderAndWait(
                <limel-button-group value={buttons} />
            );

            expect(
                colorsOf(root.shadowRoot.querySelector('limel-badge'))
            ).toEqual(colored);
        });

        it('shows no badge for a count of zero, also when it is a Badge', async () => {
            const { root } = await renderAndWait(
                <limel-button-group
                    value={[
                        {
                            id: '1',
                            title: 'Inbox',
                            badge: { label: 0, description: 'unread emails' },
                        },
                    ]}
                />
            );

            expect(root.shadowRoot.querySelector('limel-badge')).toBeNull();
        });
    });

    describe('limel-picker', () => {
        it('passes the whole badge of the picked item on to the chip', async () => {
            const { root } = await renderAndWait(
                <limel-picker
                    label="Folder"
                    value={{ text: 'Inbox', value: 1, badge: badge }}
                />
            );
            const chipSet = root.shadowRoot.querySelector('limel-chip-set');
            const chip = chipSet.shadowRoot.querySelector('limel-chip');

            expect(
                colorsOf(chip.shadowRoot.querySelector('limel-badge'))
            ).toEqual(colored);
        });
    });

    describe('a badge inside a component that has a tooltip or can be clicked', () => {
        const withDescription = { label: 5, description: 'unread emails' };

        const cases: Array<[string, () => ReturnType<typeof h>, boolean]> = [
            [
                'limel-dock-button',
                () => (
                    <limel-dock-button
                        item={{ id: 'a', label: 'A', icon: 'inbox', badge: 3 }}
                    />
                ),
                false,
            ],
            [
                'limel-shortcut',
                () => (
                    <limel-shortcut
                        badge={withDescription}
                        link={{ href: '#' }}
                    />
                ),
                true,
            ],
            [
                'limel-info-tile',
                () => <limel-info-tile value={7} badge={withDescription} />,
                true,
            ],
            [
                'limel-menu-item-meta',
                () => <limel-menu-item-meta badge={withDescription} />,
                true,
            ],
            [
                'limel-menu',
                () => <limel-menu items={[{ text: 'A', badge: 3 }]} />,
                true,
            ],
        ];

        it.each(cases)(
            'does not get a tooltip of its own in %s',
            async (_, element, shadow) => {
                const { root } = await renderAndWait(element());
                const limelBadge = (
                    shadow ? root.shadowRoot : root
                ).querySelector('limel-badge');

                expect(getComputedStyle(limelBadge).pointerEvents).toBe('none');
            }
        );
    });
});
