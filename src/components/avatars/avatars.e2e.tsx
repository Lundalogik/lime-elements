import { render, h } from '@stencil/vitest';
import { userEvent } from 'vitest/browser';
import { Avatar } from './avatars.types';
import { avatarGeometry, getRowWidth } from './get-visible-count';

const people = (count: number): Avatar[] =>
    Array.from({ length: count }, (_, index) => ({
        name: `Person Number${index}`,
    }));

const pixelsPerRem = () =>
    Number.parseFloat(getComputedStyle(document.documentElement).fontSize);

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe('limel-avatars', () => {
    async function setup(
        items: Avatar[],
        maxVisible = 5,
        width = '40rem',
        size?: string
    ) {
        const { root, waitForChanges } = await render(
            <section style={{ width }}>
                <limel-avatars
                    items={items}
                    maxVisible={maxVisible}
                    style={size ? { '--avatars-size': size } : undefined}
                />
            </section>
        );
        await waitForChanges();
        const avatars = root.querySelector('limel-avatars')!;
        const lis = () => [...avatars.shadowRoot!.querySelectorAll('li')];

        return { root, avatars, lis, waitForChanges };
    }

    describe('when an avatar is hovered', () => {
        test('the component keeps its width, and the other avatars move aside', async () => {
            const { avatars, lis } = await setup(people(5));
            const widthBefore = avatars.getBoundingClientRect().width;
            const leftBefore = lis().map(
                (li) => li.getBoundingClientRect().left
            );

            await userEvent.hover(lis()[2]);
            await sleep(400);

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

                await userEvent.hover(lis()[index]);
                await sleep(400);

                const bounds = avatars.getBoundingClientRect();
                const ring = avatarGeometry.ring * pixelsPerRem() - 0.5;
                for (const li of lis()) {
                    const { left, right } = li.getBoundingClientRect();
                    expect(left).toBeGreaterThanOrEqual(bounds.left + ring);
                    expect(right).toBeLessThanOrEqual(bounds.right - ring);
                }
            }
        );

        test('shows the tooltip', async () => {
            const { lis } = await setup([
                { name: 'Maja Lindqvist', helperLabel: 'Manager' },
            ]);

            await userEvent.hover(lis()[0]);
            await sleep(900);

            const tooltip = lis()[0].querySelector('limel-tooltip')!;
            const portal = tooltip.shadowRoot!.querySelector('limel-portal')!;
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
            await sleep(900);

            expect(avatars.shadowRoot!.activeElement).toBe(lis()[1]);
            expect(lis()[2].getBoundingClientRect().left).toBeGreaterThan(
                lastLeft
            );
            expect(avatars.getBoundingClientRect().width).toBe(widthBefore);
            const portal = lis()[1]
                .querySelector('limel-tooltip')!
                .shadowRoot!.querySelector('limel-portal')!;
            expect(portal.visible).toBe(true);
        });
    });

    describe('when there is not enough room', () => {
        test('moves the avatars that do not fit into the +X tile, and brings them back', async () => {
            const { root, lis } = await setup(people(8), 8, '40rem');
            expect(lis()).toHaveLength(8);

            const section = root as HTMLElement;
            section.style.width = `${getRowWidth(5)}rem`;
            await sleep(300);

            const narrow = lis();
            expect(narrow).toHaveLength(5);
            expect(narrow.at(-1)!.querySelector('button')).not.toBeNull();
            expect(narrow.at(-1)!.textContent).toContain('+4');

            section.style.width = '40rem';
            await sleep(300);

            expect(lis()).toHaveLength(8);
        });

        test('never takes more room than it is given', async () => {
            const { avatars } = await setup(people(8), 8, '10rem');
            await sleep(300);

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

    test('bigger avatars make fewer of them fit', async () => {
        const width = `${getRowWidth(6)}rem`;
        const small = await setup(people(12), 5, width);
        const big = await setup(people(12), 5, width, '4rem');

        expect(small.lis()).toHaveLength(6);
        await expect.poll(() => big.lis().length).toBeLessThan(6);
    });
});
