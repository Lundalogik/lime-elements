import { render, h } from '@stencil/vitest';
import { userEvent } from 'vitest/browser';
import { ListItem } from '../list-item/list-item.types';
import { Avatar } from './avatars.types';
import { avatarGeometry, getRowWidth } from './get-visible-count';

const people = (count: number): Avatar[] =>
    Array.from({ length: count }, (_, index) => ({
        name: `Person Number${index}`,
    }));

const pixelsPerRem = () =>
    Number.parseFloat(getComputedStyle(document.documentElement).fontSize);

const pictureScale = (li: Element) =>
    getComputedStyle(li.querySelector('limel-initials')!).scale;

const findDeepAll = (root: ParentNode, selector: string): Element[] => [
    ...root.querySelectorAll(selector),
    ...[...root.querySelectorAll('*')].flatMap((element) =>
        element.shadowRoot ? findDeepAll(element.shadowRoot, selector) : []
    ),
];

describe('limel-avatars', () => {
    async function setup(
        items: Avatar[],
        maxVisible = 5,
        width = '40rem',
        size?: string,
        type?: 'selectable'
    ) {
        const { root, waitForChanges } = await render(
            <section style={{ width }}>
                <limel-avatars
                    items={items}
                    maxVisible={maxVisible}
                    type={type}
                    style={size ? { '--avatars-size': size } : undefined}
                />
            </section>
        );
        await waitForChanges();
        const avatars = root.querySelector('limel-avatars')!;
        const lis = () => [...avatars.shadowRoot!.querySelectorAll('li')];

        return { root, avatars, lis, waitForChanges };
    }

    async function hover(li: Element, lis: () => Element[]) {
        await userEvent.hover(li);
        await expect.poll(() => pictureScale(li)).toBe('1.1');
        await expect
            .poll(() => lis().filter((other) => pictureScale(other) === '0.9'))
            .toHaveLength(lis().length - 1);
    }

    describe('when an avatar is hovered', () => {
        test('the component keeps its width, and the other avatars move aside', async () => {
            const { avatars, lis } = await setup(people(5));
            const widthBefore = avatars.getBoundingClientRect().width;
            const leftBefore = lis().map(
                (li) => li.getBoundingClientRect().left
            );

            await hover(lis()[2], lis);

            expect(avatars.getBoundingClientRect().width).toBe(widthBefore);
            const leftAfter = lis().map(
                (li) => li.getBoundingClientRect().left
            );
            expect(leftAfter[0]).toBeLessThan(leftBefore[0]);
            expect(leftAfter[1]).toBeLessThan(leftBefore[1]);
            expect(leftAfter[3]).toBeGreaterThan(leftBefore[3]);
            expect(leftAfter[4]).toBeGreaterThan(leftBefore[4]);
        });

        test.each([
            ['2.5rem', 0],
            ['2.5rem', 2],
            ['2.5rem', 4],
            ['1.5rem', 0],
            ['1.5rem', 4],
            ['5rem', 0],
            ['5rem', 2],
            ['5rem', 4],
        ])(
            'the avatars of %s stay inside the component when avatar %i is hovered',
            async (size, index) => {
                const { avatars, lis } = await setup(
                    people(5),
                    5,
                    '40rem',
                    size
                );

                await hover(lis()[index], lis);

                const bounds = avatars.getBoundingClientRect();
                const ring = avatarGeometry.ring * pixelsPerRem() - 0.5;
                for (const li of lis()) {
                    const { left, right } = li.getBoundingClientRect();
                    expect(left).toBeGreaterThanOrEqual(bounds.left + ring);
                    expect(right).toBeLessThanOrEqual(bounds.right - ring);
                }
            }
        );

        test('the other avatars shrink, and the hovered one grows', async () => {
            const { lis } = await setup(people(4));

            await hover(lis()[1], lis);

            const scales = lis().map(pictureScale);
            expect(scales).toEqual(['0.9', '1.1', '0.9', '0.9']);
        });

        test('there is no gap between the avatars for the pointer to fall into', async () => {
            const { avatars, lis } = await setup(people(5));
            await hover(lis()[2], lis);

            const first = lis()[0].getBoundingClientRect();
            const last = lis()[4].getBoundingClientRect();
            const y = first.top + first.height / 2;
            const misses: number[] = [];
            for (let x = first.left + 1; x < last.right - 1; x += 1) {
                const hit = avatars
                    .shadowRoot!.elementsFromPoint(x, y)
                    .some((element) => element.matches('li'));
                if (!hit) {
                    misses.push(x);
                }
            }

            expect(misses).toEqual([]);
        });

        test('shows the tooltip', async () => {
            const { lis } = await setup([
                { name: 'Maja Lindqvist', helperLabel: 'Manager' },
            ]);

            await userEvent.hover(lis()[0]);

            const tooltip = lis()[0].querySelector('limel-tooltip')!;
            const portal = tooltip.shadowRoot!.querySelector('limel-portal')!;
            await expect.poll(() => portal.visible).toBe(true);
            expect(portal.visible).toBe(true);
        });

        test('shows the tooltip of a focused avatar after the type changed to selectable', async () => {
            const { avatars, lis, waitForChanges } = await setup(people(3));
            avatars.type = 'selectable';
            await waitForChanges();

            await userEvent.tab();

            const portal = lis()[0]
                .querySelector('limel-tooltip')!
                .shadowRoot!.querySelector('limel-portal')!;
            await expect.poll(() => portal.visible).toBe(true);
            expect(portal.visible).toBe(true);
        });

        test('shows the tooltip of a hovered avatar after the type changed to plain', async () => {
            const { avatars, lis, waitForChanges } = await setup(
                people(3),
                5,
                '40rem',
                undefined,
                'selectable'
            );
            avatars.type = undefined;
            await waitForChanges();

            await userEvent.hover(lis()[1]);

            const portal = lis()[1]
                .querySelector('limel-tooltip')!
                .shadowRoot!.querySelector('limel-portal')!;
            await expect.poll(() => portal.visible).toBe(true);
            expect(portal.visible).toBe(true);
        });
    });

    describe('when an avatar gets the focus from the keyboard', () => {
        test('the avatars around it move aside, and the tooltip is shown', async () => {
            const { avatars, lis } = await setup(people(3));
            const widthBefore = avatars.getBoundingClientRect().width;
            const lastLeft = lis()[2].getBoundingClientRect().left;

            await userEvent.tab();
            await userEvent.tab();

            expect(avatars.shadowRoot!.activeElement).toBe(lis()[1]);
            await expect
                .poll(() => lis()[2].getBoundingClientRect().left)
                .toBeGreaterThan(lastLeft);
            expect(avatars.getBoundingClientRect().width).toBe(widthBefore);
            const portal = lis()[1]
                .querySelector('limel-tooltip')!
                .shadowRoot!.querySelector('limel-portal')!;
            await expect.poll(() => portal.visible).toBe(true);
        });
    });

    describe('when there is not enough room', () => {
        test('moves the avatars that do not fit into the +X tile, and brings them back', async () => {
            const { root, lis } = await setup(people(8), 8, '40rem');
            expect(lis()).toHaveLength(8);

            const section = root as HTMLElement;
            section.style.width = `${getRowWidth(5)}rem`;
            await expect.poll(() => lis()).toHaveLength(5);

            const narrow = lis();
            expect(narrow.at(-1)!.querySelector('button')).not.toBeNull();
            expect(narrow.at(-1)!.textContent).toContain('+4');

            section.style.width = '40rem';

            await expect.poll(() => lis()).toHaveLength(8);
        });

        test('never takes more room than it is given', async () => {
            const { avatars, lis } = await setup(people(8), 8, '10rem');

            await expect.poll(() => lis().length).toBeLessThan(8);
            expect(avatars.getBoundingClientRect().width).toBeLessThanOrEqual(
                10 * pixelsPerRem() + 1
            );
        });
    });

    test('opens a list of the avatars that are left out, when the +X tile is clicked', async () => {
        const { avatars, waitForChanges } = await setup(people(10), 3);

        await userEvent.click(avatars.shadowRoot!.querySelector('button')!);
        await waitForChanges();

        expect(avatars.shadowRoot!.querySelector('limel-popover')!.open).toBe(
            true
        );
    });

    test('keeps the avatars apart while the list of the +X tile is open', async () => {
        const { avatars, lis, waitForChanges } = await setup(people(10), 3);
        const idleLeft = lis()[0].getBoundingClientRect().left;

        await userEvent.click(avatars.shadowRoot!.querySelector('button')!);
        await waitForChanges();
        await userEvent.unhover(avatars);

        await expect.poll(() => pictureScale(lis()[0])).toBe('0.9');
        expect(lis()[0].getBoundingClientRect().left).toBeLessThan(idleLeft);
    });

    test('bigger avatars make fewer of them fit', async () => {
        const width = `${getRowWidth(6)}rem`;
        const small = await setup(people(12), 5, width);
        const big = await setup(people(12), 5, width, '4rem');

        expect(small.lis()).toHaveLength(6);
        await expect.poll(() => big.lis().length).toBeLessThan(6);
    });

    test.each([
        ['2.5rem', 1],
        ['1.5rem', 0.75],
    ])(
        'shows the status as a dot in its color, %s avatars with a disc of %f rem',
        async (size, disc) => {
            const { lis } = await setup(
                [
                    {
                        name: 'Maja Lindqvist',
                        badge: {
                            description: 'Online',
                            backgroundColor: 'rgb(0, 128, 0)',
                        },
                    },
                ],
                5,
                '40rem',
                size
            );

            const badge = lis()[0].querySelector('limel-badge')!;
            const dot = badge.shadowRoot!.querySelector('span')!;
            expect(getComputedStyle(dot).backgroundColor).toBe(
                'rgb(0, 128, 0)'
            );
            expect(badge.getBoundingClientRect().width).toBeCloseTo(
                disc * pixelsPerRem(),
                0
            );
        }
    );

    test.each(['1.5rem', '2rem', '2.25rem', '3.25rem', '3.5rem'])(
        'shows as many avatars as asked for, at the size %s, when there is room',
        async (size) => {
            const { lis } = await setup(people(8), 4, '40rem', size);

            expect(lis()).toHaveLength(5);
        }
    );

    describe('the list of the +X tile', () => {
        const listOf = () =>
            findDeepAll(document.body, 'limel-list')[0] as HTMLLimelListElement;

        const openList = async (avatars: HTMLLimelAvatarsElement) => {
            await userEvent.click(
                avatars.shadowRoot!.querySelector('limel-popover > button')!
            );
            await expect.poll(() => listOf().items.length).toBeGreaterThan(0);
        };

        const selectableAvatars = (): Avatar[] => [
            { name: 'A One', value: 1, selected: true },
            { name: 'B Two', value: 2 },
            { name: 'C Three', value: 3, disabled: true },
        ];

        test('holds the people that do not fit, with the details of each', async () => {
            const { avatars } = await setup(
                [
                    { name: 'A One' },
                    { name: 'B Two' },
                    {
                        name: 'Maja Lindqvist',
                        helperLabel: 'Manager',
                        badge: { description: 'Online' },
                        image: { src: '/maja.png', alt: 'Maja' },
                    },
                ],
                0
            );
            await openList(avatars);

            const items = listOf().items as ListItem[];
            expect(items.map((item) => item.text)).toEqual([
                'A One',
                'B Two',
                'Maja Lindqvist',
            ]);
            expect(items[2]).toMatchObject({
                secondaryText: 'Manager',
                image: { src: '/maja.png', alt: '' },
                initials: { name: 'Maja Lindqvist' },
                primaryComponent: {
                    name: 'limel-badge',
                    props: { label: 'Online' },
                },
            });
            expect(items[0].secondaryText).toBeUndefined();
            expect(items[0].primaryComponent).toBeUndefined();
        });

        test('is empty until the tile is opened', async () => {
            const { avatars } = await setup(people(3), 0);
            expect(listOf().items).toEqual([]);

            await openList(avatars);

            expect(listOf().items).toHaveLength(3);
        });

        test('shows who is selected and disabled, with the avatars as values, when selectable', async () => {
            const items = selectableAvatars();
            const { avatars, waitForChanges } = await setup(items, 0);
            avatars.type = 'selectable';
            await waitForChanges();
            await openList(avatars);

            const list = listOf();
            expect(list.type).toBe('selectable');
            expect(
                (list.items as ListItem[]).map((item) => item.value)
            ).toEqual(items);
            expect((list.items as ListItem[])[0].selected).toBe(true);
            expect((list.items as ListItem[])[2].disabled).toBe(true);
        });

        test('does not show who is selected or disabled when not selectable', async () => {
            const { avatars } = await setup(selectableAvatars(), 0);
            await openList(avatars);

            const list = listOf().items as ListItem[];
            expect(list.map((item) => item.selected)).toEqual([
                undefined,
                undefined,
                undefined,
            ]);
            expect(list.map((item) => item.disabled)).toEqual([
                undefined,
                undefined,
                undefined,
            ]);
        });

        test('emits change with the avatar that was picked, and ignores the changes of the list itself', async () => {
            const items = selectableAvatars();
            const { avatars, waitForChanges } = await setup(items, 0);
            avatars.type = 'selectable';
            const received: Avatar[] = [];
            avatars.addEventListener('change', (event: Event) => {
                received.push((event as CustomEvent<Avatar>).detail);
            });
            await waitForChanges();
            await openList(avatars);
            const list = listOf();

            list.dispatchEvent(
                new CustomEvent('change', {
                    detail: { ...list.items[0], selected: false },
                    bubbles: true,
                    composed: true,
                })
            );
            list.dispatchEvent(
                new CustomEvent('interact', {
                    detail: list.items[1],
                    bubbles: true,
                    composed: true,
                })
            );

            expect(received).toEqual([items[1]]);
        });

        test('shows the selection that the consumer changed in place', async () => {
            const items: Avatar[] = [{ name: 'A One' }, { name: 'B Two' }];
            const { avatars, waitForChanges } = await setup(items, 0);
            avatars.type = 'selectable';
            await waitForChanges();
            await openList(avatars);

            items[1].selected = true;
            avatars.accessibleLabel = 'Team members';

            await expect
                .poll(() => (listOf().items as ListItem[])[1].selected)
                .toBe(true);
        });

        test('shows the new details of the people when the items change', async () => {
            const items: Avatar[] = [{ name: 'A One' }, { name: 'B Two' }];
            const { avatars } = await setup(items, 0);
            await openList(avatars);

            avatars.items = [{ ...items[0] }, { name: 'B Renamed' }];

            await expect
                .poll(() =>
                    (listOf().items as ListItem[]).map((item) => item.text)
                )
                .toEqual(['A One', 'B Renamed']);
        });
    });

    describe('when the type is selectable', () => {
        test('the arrow keys, Home and End move the focus between the avatars', async () => {
            const { avatars, lis } = await setup(people(4));
            avatars.type = 'selectable';
            const buttons = () =>
                lis().map((li) => li.querySelector('button')!);
            await expect.poll(() => buttons()[0]).not.toBeNull();

            await userEvent.tab();
            expect(avatars.shadowRoot!.activeElement).toBe(buttons()[0]);

            await userEvent.keyboard('{ArrowRight}{ArrowRight}');
            expect(avatars.shadowRoot!.activeElement).toBe(buttons()[2]);

            await userEvent.keyboard('{End}');
            expect(avatars.shadowRoot!.activeElement).toBe(buttons()[3]);

            await userEvent.keyboard('{Home}');
            expect(avatars.shadowRoot!.activeElement).toBe(buttons()[0]);
        });

        test('the one tab stop follows the avatar that got the focus last', async () => {
            const { avatars, lis } = await setup(people(4));
            avatars.type = 'selectable';
            const buttons = () =>
                lis().map((li) => li.querySelector('button')!);
            await expect.poll(() => buttons()[0]).not.toBeNull();

            buttons()[2].dispatchEvent(
                new FocusEvent('focusin', { bubbles: true, composed: true })
            );

            await expect
                .poll(() => buttons().map((button) => button.tabIndex))
                .toEqual([-1, -1, 0, -1]);
        });

        test('the End key reaches the +X tile', async () => {
            const { avatars, lis } = await setup(people(8), 3);
            avatars.type = 'selectable';
            await expect
                .poll(() => lis()[0].querySelector('button'))
                .not.toBeNull();

            lis()[0].querySelector('button')!.focus();
            await userEvent.keyboard('{End}');

            expect(avatars.shadowRoot!.activeElement).toBe(
                avatars.shadowRoot!.querySelector('limel-popover > button')
            );
        });

        test('picking in the +X list emits one change, even when another avatar is selected', async () => {
            const items: Avatar[] = people(6).map((person, index) => ({
                ...person,
                value: index,
                selected: index === 4,
            }));
            const { avatars, waitForChanges } = await setup(items, 3);
            avatars.type = 'selectable';
            const received: Avatar[] = [];
            avatars.addEventListener('change', (event: Event) => {
                received.push((event as CustomEvent<Avatar>).detail);
            });
            await waitForChanges();

            await userEvent.click(
                avatars.shadowRoot!.querySelector('limel-popover > button')!
            );
            await expect
                .poll(() => findDeepAll(document.body, 'limel-list-item'))
                .toHaveLength(3);
            await userEvent.click(
                findDeepAll(document.body, 'limel-list-item')[2]
            );

            await expect.poll(() => received.map((a) => a.value)).toEqual([5]);
            expect(received).toHaveLength(1);
        });

        test('a click on the status dot reaches the button of the avatar', async () => {
            const { avatars, lis, waitForChanges } = await setup([
                {
                    name: 'Maja Lindqvist',
                    badge: {
                        description: 'Online',
                        backgroundColor: 'rgb(0, 128, 0)',
                    },
                },
            ]);
            avatars.type = 'selectable';
            await waitForChanges();

            const dot = lis()[0]
                .querySelector('limel-badge')!
                .getBoundingClientRect();
            const [top] = avatars.shadowRoot!.elementsFromPoint(
                dot.left + dot.width / 2,
                dot.top + dot.height / 2
            );

            expect(top.matches('li > button')).toBe(true);
        });

        test('the focus moves to the +X tile when the focused avatar moves into it', async () => {
            const { root, avatars, lis, waitForChanges } = await setup(
                people(8),
                8
            );
            avatars.type = 'selectable';
            await waitForChanges();
            lis()[4].querySelector('button')!.focus();
            expect(avatars.shadowRoot!.activeElement).toBe(
                lis()[4].querySelector('button')
            );

            (root as HTMLElement).style.width = `${getRowWidth(3)}rem`;

            await expect
                .poll(() =>
                    avatars.shadowRoot!.activeElement?.matches(
                        'limel-popover > button'
                    )
                )
                .toBe(true);
        });

        test('the list of the +X tile stays closed when the tile comes back', async () => {
            const { root, avatars, lis } = await setup(people(8), 8);
            const section = root as HTMLElement;
            section.style.width = `${getRowWidth(4)}rem`;
            await expect.poll(() => lis().length).toBe(4);
            await userEvent.click(
                avatars.shadowRoot!.querySelector('limel-popover > button')!
            );
            const popover = () =>
                avatars.shadowRoot!.querySelector('limel-popover');
            await expect.poll(() => popover()!.open).toBe(true);

            section.style.width = '40rem';
            await expect.poll(() => lis().length).toBe(8);
            section.style.width = `${getRowWidth(4)}rem`;
            await expect.poll(() => lis().length).toBe(4);

            expect(popover()!.open).toBe(false);
        });

        test('Enter selects the focused avatar', async () => {
            const items = people(3);
            const { avatars } = await setup(items);
            avatars.type = 'selectable';
            const received: Avatar[] = [];
            avatars.addEventListener('change', (event: Event) => {
                received.push((event as CustomEvent<Avatar>).detail);
            });
            await expect
                .poll(() => avatars.shadowRoot!.querySelector('button'))
                .not.toBeNull();

            await userEvent.tab();
            await userEvent.keyboard('{ArrowRight}{Enter}');

            await expect.poll(() => received).toEqual([items[1]]);
            expect(received).toHaveLength(1);
        });
    });
});
