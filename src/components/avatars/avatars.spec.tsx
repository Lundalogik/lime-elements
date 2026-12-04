import { render, h, RenderResult } from '@stencil/vitest';
import { test, expect, afterEach, describe, vi } from 'vitest';
import { Avatar } from './avatars.types';

let rendered: RenderResult;

afterEach(() => {
    rendered?.unmount();
});

const people = (count: number): Avatar[] =>
    Array.from({ length: count }, (_, index) => ({
        name: `Person Number${index}`,
    }));

const items = () => [...rendered.root!.shadowRoot!.querySelectorAll('li')];

const buttons = () => [
    ...rendered.root!.shadowRoot!.querySelectorAll('li > button'),
];

const tooltipOf = (li: Element) => li.querySelector('limel-tooltip')!;

describe('avatars', () => {
    test('shows an avatar named after each item', async () => {
        rendered = await render(<limel-avatars items={people(3)} />);

        expect(items().map((li) => li.getAttribute('aria-label'))).toEqual([
            'Person Number0',
            'Person Number1',
            'Person Number2',
        ]);
    });

    test('renders nothing without items', async () => {
        rendered = await render(<limel-avatars items={[]} />);

        expect(rendered.root!.shadowRoot!.querySelector('ul')).toBeNull();
    });

    test('makes every avatar reachable with the keyboard', async () => {
        rendered = await render(<limel-avatars items={people(2)} />);

        expect(items().map((li) => li.tabIndex)).toEqual([0, 0]);
    });
});

describe('the picture', () => {
    test('shows initials when there is no image', async () => {
        rendered = await render(
            <limel-avatars items={[{ name: 'Maja Lindqvist' }]} />
        );

        const initials =
            rendered.root!.shadowRoot!.querySelector('limel-initials')!;
        expect(initials.name).toBe('Maja Lindqvist');
        expect(initials.nameType).toBe('default');
    });

    test('reads the name the way that nameType says', async () => {
        rendered = await render(
            <limel-avatars
                items={[{ name: 'Northwind AB', nameType: 'company' }]}
            />
        );

        const initials =
            rendered.root!.shadowRoot!.querySelector('limel-initials')!;
        expect(initials.nameType).toBe('company');
    });

    test('shows the image instead of the initials, without alt text', async () => {
        rendered = await render(
            <limel-avatars
                items={[
                    {
                        name: 'Maja Lindqvist',
                        image: { src: '/maja.png', alt: 'A portrait of Maja' },
                    },
                ]}
            />
        );

        const shadow = rendered.root!.shadowRoot!;
        expect(shadow.querySelector('limel-initials')).toBeNull();
        expect(shadow.querySelector('img')!.getAttribute('alt')).toBe('');
    });
});

describe('the tooltip', () => {
    test('has the name as label, and the helper label below it', async () => {
        rendered = await render(
            <limel-avatars
                items={[{ name: 'Maja Lindqvist', helperLabel: 'Manager' }]}
            />
        );

        const tooltip = tooltipOf(items()[0]);
        expect(tooltip.label).toBe('Maja Lindqvist');
        expect(tooltip.helperLabel).toBe('Manager');
    });

    test('has no helper label when the item has neither helper label nor status', async () => {
        rendered = await render(<limel-avatars items={people(1)} />);

        expect(tooltipOf(items()[0]).helperLabel).toBeUndefined();
    });

    test('adds the description of the badge to the helper label', async () => {
        rendered = await render(
            <limel-avatars
                items={[
                    {
                        name: 'Maja Lindqvist',
                        helperLabel: 'Manager',
                        badge: { description: 'Online' },
                    },
                    {
                        name: 'Jonas Berg',
                        badge: { description: 'Idle' },
                    },
                ]}
            />
        );

        const [first, second] = items().map(tooltipOf);
        expect(first.helperLabel).toBe('Manager · Online');
        expect(second.helperLabel).toBe('Idle');
    });
});

describe('the badge', () => {
    test('is a dot in the color of the badge, without text', async () => {
        rendered = await render(
            <limel-avatars
                items={[
                    {
                        name: 'Maja Lindqvist',
                        badge: {
                            label: 5,
                            description: 'Online',
                            backgroundColor: 'rgb(1, 2, 3)',
                        },
                    },
                ]}
            />
        );

        const badge = items()[0].querySelector('limel-badge')!;
        expect(badge.style.getPropertyValue('--badge-background-color')).toBe(
            'rgb(1, 2, 3)'
        );
        expect(badge.label).toBeUndefined();
        expect(badge.description).toBeUndefined();
    });

    test('leaves the colors to the badge when the item sets none', async () => {
        rendered = await render(
            <limel-avatars
                items={[
                    { name: 'Maja Lindqvist', badge: { description: 'Away' } },
                ]}
            />
        );

        const style = items()[0].querySelector('limel-badge')!.style;
        expect(style.getPropertyValue('--badge-background-color')).toBe('');
        expect(style.getPropertyValue('--badge-text-color')).toBe('');
    });

    test('is not shown when the item has no badge', async () => {
        rendered = await render(<limel-avatars items={people(1)} />);

        expect(items()[0].querySelector('limel-badge')).toBeNull();
    });
});

describe('maxVisible', () => {
    test('gathers the rest in a +X tile', async () => {
        rendered = await render(
            <limel-avatars items={people(10)} maxVisible={4} />
        );

        const lis = items();
        expect(lis).toHaveLength(5);
        const button = lis[4].querySelector('button')!;
        expect(button).toEqualText('+6');
        expect(button.getAttribute('aria-label')).toBe('Show +6 more');
    });

    test('shows the avatar instead of a +1 tile', async () => {
        rendered = await render(
            <limel-avatars items={people(5)} maxVisible={4} />
        );

        expect(items()).toHaveLength(5);
        expect(rendered.root!.shadowRoot!.querySelector('button')).toBeNull();
    });

    test('names the +X tile in the language of the component', async () => {
        rendered = await render(
            <limel-avatars items={people(10)} maxVisible={2} language="sv" />
        );

        expect(
            rendered
                .root!.shadowRoot!.querySelector('button')!
                .getAttribute('aria-label')
        ).toBe('Visa +8 till');
    });
});

describe('when the picture fails to load', () => {
    test('shows the initials instead, in the row', async () => {
        const image = { src: '/broken.png', alt: '' };
        rendered = await render(
            <limel-avatars
                maxVisible={1}
                items={[
                    { name: 'Maja Lindqvist', image },
                    { name: 'Omar Haddad', image },
                    { name: 'Ida Berg', image },
                ]}
            />
        );

        items()[0].querySelector('img')!.dispatchEvent(new Event('error'));
        await rendered.waitForChanges();

        expect(items()[0].querySelector('img')).toBeNull();
        expect(items()[0].querySelector('limel-initials')!.name).toBe(
            'Maja Lindqvist'
        );
    });
});

describe('when the type is selectable', () => {
    const selectable = (): Avatar[] => [
        { name: 'A One', value: 1, selected: true },
        { name: 'B Two', value: 2 },
        { name: 'C Three', value: 3, disabled: true },
    ];

    test('makes the avatars buttons that say whether they are selected', async () => {
        rendered = await render(
            <limel-avatars type="selectable" items={selectable()} />
        );

        expect(
            buttons().map((button) => button.getAttribute('aria-label'))
        ).toEqual(['A One', 'B Two', 'C Three']);
        expect(
            buttons().map((button) => button.getAttribute('aria-pressed'))
        ).toEqual(['true', 'false', 'false']);
        expect(buttons()[2].getAttribute('aria-disabled')).toBe('true');
    });

    test('gives only one avatar a place in the tab order', async () => {
        rendered = await render(
            <limel-avatars type="selectable" items={selectable()} />
        );

        expect(buttons().map((button) => button.tabIndex)).toEqual([0, -1, -1]);
    });

    test('emits change with the avatar that was clicked', async () => {
        const avatars = selectable();
        rendered = await render(
            <limel-avatars type="selectable" items={avatars} />
        );
        const received: Avatar[] = [];
        rendered.root!.addEventListener('change', (event: Event) => {
            received.push((event as CustomEvent<Avatar>).detail);
        });

        buttons()[1].click();

        expect(received).toEqual([avatars[1]]);
    });

    test('does not emit change for a disabled avatar', async () => {
        rendered = await render(
            <limel-avatars type="selectable" items={selectable()} />
        );
        const received: Avatar[] = [];
        rendered.root!.addEventListener('change', (event: Event) => {
            received.push((event as CustomEvent<Avatar>).detail);
        });

        buttons()[2].click();

        expect(received).toEqual([]);
    });

    test('marks the +X tile when an avatar in its list is selected', async () => {
        const avatars = selectable();
        rendered = await render(
            <limel-avatars
                type="selectable"
                maxVisible={0}
                language="en"
                items={[avatars[0], avatars[1]]}
            />
        );
        const tile = rendered.root!.shadowRoot!.querySelector(
            'limel-popover > button'
        )!;

        expect(tile.dataset.selected).toBe('');
        expect(tile.getAttribute('aria-label')).toBe(
            'Show +2 more, including the selected'
        );
    });

    test('does not mark the +X tile when nobody in its list is selected', async () => {
        rendered = await render(
            <limel-avatars
                type="selectable"
                maxVisible={0}
                items={[{ name: 'B Two', value: 2 }, { name: 'D Four' }]}
            />
        );
        const tile = rendered.root!.shadowRoot!.querySelector(
            'limel-popover > button'
        )!;

        expect(tile.dataset.selected).toBeUndefined();
    });
});

describe('an unusable maxVisible', () => {
    test('warns, and shows only the +X tile', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        rendered = await render(
            <limel-avatars maxVisible={-1} items={people(3)} />
        );

        expect(warn).toHaveBeenCalledOnce();
        expect(items()).toHaveLength(1);
        warn.mockRestore();
    });

    test('does not warn when maxVisible is Infinity, which means no limit', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        rendered = await render(
            <limel-avatars maxVisible={Infinity} items={people(3)} />
        );

        expect(warn).not.toHaveBeenCalled();
        expect(items()).toHaveLength(3);
        warn.mockRestore();
    });
});

describe('when the type is not set', () => {
    test('does not make the avatars buttons, or emit change', async () => {
        rendered = await render(<limel-avatars items={people(2)} />);
        const received: Avatar[] = [];
        rendered.root!.addEventListener('change', (event: Event) => {
            received.push((event as CustomEvent<Avatar>).detail);
        });

        items()[0].click();

        expect(items()[0].getAttribute('role')).toBeNull();
        expect(received).toEqual([]);
    });
});

describe('the accessible label', () => {
    test('names the group of avatars', async () => {
        rendered = await render(
            <limel-avatars accessibleLabel="Team members" items={people(2)} />
        );

        const list = rendered.root!.shadowRoot!.querySelector('ul')!;
        expect(list.getAttribute('aria-label')).toBe('Team members');
    });

    test('names the group of selectable avatars too', async () => {
        rendered = await render(
            <limel-avatars
                type="selectable"
                accessibleLabel="Team members"
                items={people(2)}
            />
        );

        const list = rendered.root!.shadowRoot!.querySelector('ul')!;
        expect(list.getAttribute('role')).toBe('toolbar');
        expect(list.getAttribute('aria-label')).toBe('Team members');
    });
});
