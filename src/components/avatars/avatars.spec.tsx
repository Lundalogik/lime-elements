import { render, h, RenderResult } from '@stencil/vitest';
import { test, expect, afterEach, describe } from 'vitest';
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

const findDeep = (root: ParentNode, selector: string): any => {
    const found = root.querySelector(selector);
    if (found) {
        return found;
    }

    for (const element of root.querySelectorAll('*')) {
        const inside =
            element.shadowRoot && findDeep(element.shadowRoot, selector);
        if (inside) {
            return inside;
        }
    }
};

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

    test('is not shown when the item has no badge', async () => {
        rendered = await render(<limel-avatars items={people(1)} />);

        expect(items()[0].querySelector('limel-badge')).toBeNull();
    });
});

describe('maxVisible', () => {
    test('gathers the rest in a +X tile with a list of them', async () => {
        rendered = await render(
            <limel-avatars items={people(10)} maxVisible={4} />
        );

        const lis = items();
        expect(lis).toHaveLength(5);
        const button = lis[4].querySelector('button')!;
        expect(button).toEqualText('+6');
        expect(button.getAttribute('aria-label')).toBe('Show +6 more');
        const list = findDeep(lis[4], 'limel-list');
        expect(list.items.map((item: any) => item.text)).toEqual(
            people(10)
                .slice(4)
                .map((person) => person.name)
        );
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

describe('the list in the +X tile', () => {
    test('has the helper label as secondary text, and the status as a badge', async () => {
        rendered = await render(
            <limel-avatars
                maxVisible={0}
                items={[
                    { name: 'A One' },
                    { name: 'B Two' },
                    {
                        name: 'Maja Lindqvist',
                        helperLabel: 'Manager',
                        badge: { description: 'Online' },
                        image: { src: '/maja.png', alt: 'Maja' },
                    },
                ]}
            />
        );

        const list = findDeep(rendered.root!.shadowRoot!, 'limel-list');
        expect(list.items[2]).toMatchObject({
            text: 'Maja Lindqvist',
            secondaryText: 'Manager',
            image: { src: '/maja.png', alt: '' },
            initials: { name: 'Maja Lindqvist' },
            primaryComponent: {
                name: 'limel-badge',
                props: { label: 'Online' },
            },
        });
        expect(list.items[0].secondaryText).toBeUndefined();
        expect(list.items[0].primaryComponent).toBeUndefined();
    });
});
