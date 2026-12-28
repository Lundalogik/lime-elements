import {
    applyProps,
    createCellView,
    createHeaderView,
    toAggregateText,
} from './cells';
import { Column, ColumnAggregatorType } from '../table/table.types';

describe('createCellView', () => {
    let column: Column;
    const row = { id: 1, foo: 'Foo', bar: false };

    beforeEach(() => {
        column = { field: 'foo', title: 'Foo' };
    });

    describe('when the column has neither a formatter nor a component', () => {
        it('shows the value of the field as text', () => {
            expect(createCellView(column, row)).toEqual({
                rawValue: 'Foo',
                text: 'Foo',
            });
        });

        it('keeps markup in the value as plain text', () => {
            const view = createCellView(column, { foo: '<b>bold</b>' });

            expect(view).toEqual({
                rawValue: '<b>bold</b>',
                text: '<b>bold</b>',
            });
        });
    });

    describe('when a formatter is given', () => {
        it('shows the formatted value', () => {
            column.formatter = (value) => `formatted: ${value}`;

            expect(createCellView(column, row)).toEqual({
                rawValue: 'Foo',
                text: 'formatted: Foo',
            });
        });

        it('gives the formatter the value and the row', () => {
            column.formatter = vi.fn().mockReturnValue('');
            createCellView(column, row);

            expect(column.formatter).toHaveBeenCalledWith('Foo', row);
        });
    });

    describe('when a component is given', () => {
        it('renders the component with the field, the value and the row', () => {
            column.component = { name: 'h1' };

            const { component } = createCellView(column, row);

            expect(component.name).toBe('h1');
            expect(component.props).toEqual({
                field: 'foo',
                value: 'Foo',
                data: row,
            });
        });

        it('gives the rendered element its properties', () => {
            column.component = { name: 'h1', props: { bar: 'baz' } };
            const element = document.createElement('h1');

            createCellView(column, row).component.ref(element);

            expect(element).toHaveProperty('bar', 'baz');
            expect(element).toHaveProperty('value', 'Foo');
            expect((element as any).data).toBe(row);
        });

        it('adds the configured properties and the ones from the factory', () => {
            const propsFactory = vi.fn().mockReturnValue({ limetype: 'bar' });
            column.component = {
                name: 'h1',
                props: { bar: 'baz' },
                propsFactory: propsFactory,
            };

            const view = createCellView(column, row);

            expect(propsFactory).toHaveBeenCalledWith(row);
            expect(view.component.props).toEqual({
                bar: 'baz',
                limetype: 'bar',
                field: 'foo',
                value: 'Foo',
                data: row,
            });
        });

        it('lets the factory override the configured properties', () => {
            column.component = {
                name: 'h1',
                props: { bar: 'configured' },
                propsFactory: () => ({ bar: 'from factory' }),
            };

            expect(createCellView(column, row).component.props.bar).toBe(
                'from factory'
            );
        });

        it('gives the component the formatted value', () => {
            column.formatter = (value) => `formatted: ${value}`;
            column.component = { name: 'h1' };

            expect(createCellView(column, row).component.props.value).toBe(
                'formatted: Foo'
            );
        });

        it('gives the component a value that is not a string as it is', () => {
            const value = { nested: true };
            column.component = { name: 'h1' };

            expect(
                createCellView(column, { foo: value }).component.props.value
            ).toBe(value);
        });
    });

    describe('when the component does not exist', () => {
        let warn: ReturnType<typeof vi.spyOn>;

        beforeEach(() => {
            warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
            column.component = { name: 'limel-does-not-exist' };
        });

        afterEach(() => {
            warn.mockRestore();
        });

        it('shows the value as text, and says which component is missing', () => {
            expect(createCellView(column, row)).toEqual({
                rawValue: 'Foo',
                text: 'Foo',
                missingComponent: 'limel-does-not-exist',
            });
        });

        it('warns once per column', () => {
            createCellView(column, row);
            createCellView(column, row);

            expect(warn).toHaveBeenCalledTimes(1);
        });

        it('shows the value as text when the name is not one an element can have', () => {
            column.component = { name: 'my widget' };

            expect(createCellView(column, row)).toEqual({
                rawValue: 'Foo',
                text: 'Foo',
                missingComponent: 'my widget',
            });
        });

        it('only warns about the missing component when the value is an object', () => {
            const view = createCellView(column, { id: 1, foo: { a: 1 } });

            expect(view.text).toBe('');
            expect(warn).toHaveBeenCalledTimes(1);
            expect(warn.mock.calls[0][0]).toContain('is not registered');
        });
    });

    describe('when a value is an object that cannot be shown as text', () => {
        let warn: ReturnType<typeof vi.spyOn>;

        beforeEach(() => {
            warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        });

        afterEach(() => {
            warn.mockRestore();
        });

        it('leaves the cell empty, and warns once per column without showing the value', () => {
            const rowWithObject = { id: 1, foo: { secret: 'value' } };

            expect(createCellView(column, rowWithObject).text).toBe('');
            expect(createCellView(column, rowWithObject).text).toBe('');
            expect(warn).toHaveBeenCalledTimes(1);
            expect(warn.mock.calls[0][0]).toContain('"foo"');
            expect(warn.mock.calls[0][0]).not.toContain('secret');
        });

        it('leaves the cell empty, and warns, for an element that has a text form of its own', () => {
            const link = { nodeType: 1, toString: () => 'https://lime.tech' };
            column.formatter = () => link as any;

            expect(createCellView(column, row).text).toBe('');
            expect(warn).toHaveBeenCalledTimes(1);
        });

        it('does not warn for an empty value', () => {
            createCellView(column, { id: 1, foo: null });

            expect(warn).not.toHaveBeenCalled();
        });

        it('says that the `formatter` is to return text when the object comes from it', () => {
            column.formatter = () => ({ secret: 'value' }) as any;

            createCellView(column, row);

            expect(warn.mock.calls[0][0]).toContain(
                'Let the `formatter` of the column return text'
            );
        });

        it('does not warn for an empty list, and leaves the cell empty for a list that holds an object', () => {
            expect(createCellView(column, { id: 1, foo: [] }).text).toBe('');
            expect(warn).not.toHaveBeenCalled();

            const rowWithList = { id: 2, foo: [{ secret: 'value' }] };
            expect(createCellView(column, rowWithList).text).toBe('');
            expect(warn).toHaveBeenCalledTimes(1);
        });

        it('leaves the cell empty for a list that holds a symbol wrapped in an object', () => {
            const rowWithList = {
                id: 1,
                foo: ['sales', new Object(Symbol('vip'))],
            };

            expect(createCellView(column, rowWithList).text).toBe('');
            expect(warn).toHaveBeenCalledTimes(1);
        });

        it('says that the value in `aggregates` is to be text when the column has no `aggregator`', () => {
            toAggregateText(column, { secret: 'value' });

            expect(warn.mock.calls[0][0]).toContain('in `aggregates`');
        });

        it('says that the `formatter` is to return text when it formats the total of a built-in aggregator', () => {
            column.aggregator = ColumnAggregatorType.Sum;
            column.formatter = () => ({ secret: 'value' }) as unknown as string;

            expect(toAggregateText(column, { secret: 'value' })).toBe('');
            expect(warn.mock.calls[0][0]).toContain('`formatter`');
            expect(warn.mock.calls[0][0]).not.toContain('`aggregator`');
        });

        it('names both the `formatter` and the value in `aggregates` when the column has a formatter and no `aggregator`', () => {
            column.formatter = String;

            toAggregateText(column, { secret: 'value' });

            expect(warn.mock.calls[0][0]).toContain('`formatter`');
            expect(warn.mock.calls[0][0]).toContain('in `aggregates`');
            expect(warn.mock.calls[0][0]).toContain('`value`');
        });

        it('says that the `aggregator` is to return text when it is a function, also with a formatter', () => {
            column.aggregator = () => ({ secret: 'value' });
            column.formatter = String;

            toAggregateText(column, { secret: 'value' });

            expect(warn.mock.calls[0][0]).toContain('`aggregator`');
        });

        it('shows an aggregate as empty, and says once that the `aggregator` is to return text', () => {
            column.aggregator = () => ({ secret: 'value' });

            expect(toAggregateText(column, { secret: 'value' })).toBe('');
            expect(toAggregateText(column, { secret: 'value' })).toBe('');
            expect(warn).toHaveBeenCalledTimes(1);
            expect(warn.mock.calls[0][0]).toContain('"foo"');
            expect(warn.mock.calls[0][0]).toContain('`aggregator`');
            expect(warn.mock.calls[0][0]).not.toContain('secret');
        });
    });

    it('shows the value as text when the component has no name', () => {
        column.component = { name: '' };

        expect(createCellView(column, row)).toEqual({
            rawValue: 'Foo',
            text: 'Foo',
        });
    });
});

describe('createHeaderView', () => {
    it('merges the configured properties with the ones from the factory', () => {
        const propsFactory = vi.fn().mockReturnValue({ icon: 'menu' });
        const column: Column = {
            field: 'foo',
            title: 'Foo',
            headerComponent: {
                name: 'limel-example-header-menu',
                props: { items: [] },
                propsFactory: propsFactory,
            },
        };

        const view = createHeaderView(column);

        expect(view.name).toBe('limel-example-header-menu');
        expect(view.props).toEqual({ items: [], icon: 'menu' });
        expect(propsFactory).toHaveBeenCalledWith(null);
    });
});

describe('applyProps', () => {
    let element: HTMLElement;

    beforeEach(() => {
        element = document.createElement('div');
    });

    it('sets values as properties, so that objects arrive as they are', () => {
        const data = { id: 1 };
        applyProps(element, { data: data, label: 'text' });

        expect((element as any).data).toBe(data);
        expect(element).toHaveProperty('label', 'text');
        expect(element.hasAttribute('label')).toBe(false);
    });

    it('adds a function named like `onMyEvent` as a listener for `myEvent`', () => {
        const listener = vi.fn();
        applyProps(element, { onMyEvent: listener });

        element.dispatchEvent(new CustomEvent('myEvent'));

        expect(listener).toHaveBeenCalledTimes(1);
    });

    it('also listens for the native event of that name, such as `keydown` for `onKeyDown`', () => {
        const listener = vi.fn();
        Object.defineProperty(element, 'onkeydown', { value: null });
        applyProps(element, { onKeyDown: listener });

        element.dispatchEvent(new Event('keydown'));

        expect(listener).toHaveBeenCalledTimes(1);
    });

    it('stops listening for the native event when the listener is taken away', () => {
        const listener = vi.fn();
        Object.defineProperty(element, 'onkeydown', { value: null });
        applyProps(element, { onKeyDown: listener });
        applyProps(element, {});

        element.dispatchEvent(new Event('keydown'));

        expect(listener).not.toHaveBeenCalled();
    });

    it('sets a function that is not named like a listener as a property', () => {
        const formatter = () => '';
        applyProps(element, { formatter: formatter });

        expect((element as any).formatter).toBe(formatter);
    });

    it('removes the listeners it added before, when given new properties', () => {
        const oldListener = vi.fn();
        const newListener = vi.fn();
        applyProps(element, { onMyEvent: oldListener });
        applyProps(element, { onMyEvent: newListener });

        element.dispatchEvent(new CustomEvent('myEvent'));

        expect(oldListener).not.toHaveBeenCalled();
        expect(newListener).toHaveBeenCalledTimes(1);
    });

    it('clears a property that the new properties no longer have', () => {
        applyProps(element, { href: '/first', label: 'text' });
        applyProps(element, { label: 'text' });

        expect((element as any).href).toBeUndefined();
        expect(element).toHaveProperty('label', 'text');
    });

    it('removes the attribute of a native property that it no longer gets', () => {
        const link = document.createElement('a');
        applyProps(link, { href: '/first' });
        applyProps(link, {});

        expect(link.hasAttribute('href')).toBe(false);
    });

    it('empties the text of a native input that no longer gets a value', () => {
        const input = document.createElement('input');
        applyProps(input, { value: 'first' });
        applyProps(input, {});

        expect(input.value).toBe('');
    });

    it('does not add a listener twice when given the same properties again', () => {
        const listener = vi.fn();
        const props = { onMyEvent: listener };
        applyProps(element, props);
        applyProps(element, props);

        element.dispatchEvent(new CustomEvent('myEvent'));

        expect(listener).toHaveBeenCalledTimes(1);
    });

    it('does nothing when there is no element', () => {
        expect(() => applyProps(null, { label: 'text' })).not.toThrow();
    });
});
