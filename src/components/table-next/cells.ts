import { Column, RowData } from '../table/table.types';
import { formatsTotal } from './aggregation';
import { hasTextForm, toText } from './values';
import { warnOnce } from './warn';

/**
 * A component to render, and the properties to give it
 */
export interface ComponentView {
    name: string;
    props: Record<string, any>;
    /**
     * The properties that the element declares itself, and the event
     * listeners. They are given to it when it is created, so that it has
     * them before it is connected
     */
    ownProps: Record<string, any>;
    /**
     * Gives the rendered element its properties
     */
    ref: (element: HTMLElement) => void;
}

/**
 * What a cell shows: either plain text, or a component
 */
export interface CellView {
    /**
     * The value of the field when the view was made, before any formatting
     */
    rawValue: unknown;
    text?: string;
    component?: ComponentView;
    /**
     * The component the column asks for, when the browser does not know it
     * yet and the cell shows text in its place
     */
    missingComponent?: string;
}

const warnedColumns = new WeakSet<Column>();
const columnsWithObjectValues = new WeakSet<Column>();
const columnsWithObjectAggregates = new WeakSet<Column>();
const appliedProps = new WeakMap<HTMLElement, Record<string, any>>();

const isEventListener = (value: unknown, key: string) =>
    typeof value === 'function' && /^on[A-Z]/.test(key);

const getEventNames = (element: HTMLElement, key: string) => {
    const name = key.charAt(2).toLowerCase() + key.slice(3);
    const nativeName = name.toLowerCase();
    const hasNativeEvent =
        nativeName !== name && element[`on${nativeName}`] !== undefined;

    return hasNativeEvent ? [name, nativeName] : [name];
};

const nativeDefaults = new Map<string, unknown>();

const getNativeDefault = (tagName: string, key: string): unknown => {
    const id = `${tagName}:${key}`;
    if (!nativeDefaults.has(id)) {
        nativeDefaults.set(id, document.createElement(tagName)[key]);
    }

    return nativeDefaults.get(id);
};

/**
 * A native property such as `href` mirrors an attribute, and setting it to
 * `undefined` would write the text "undefined" into that attribute. A native
 * boolean that keeps a state of its own, such as the `checked` of an input,
 * goes back to the default of its element. A native text property that
 * keeps a text of its own, such as the `value` of an input, would show the
 * text "undefined", so it gets an empty text.
 *
 * @param element - the element to update
 * @param key - the name of the property to clear
 */
function clearProperty(element: HTMLElement, key: string) {
    const hadAttribute = element.hasAttribute(key);
    const textBefore = element[key];
    element.removeAttribute(key);

    const isNative =
        !element.tagName.includes('-') &&
        Reflect.has(Object.getPrototypeOf(element), key);
    if (isNative && typeof element[key] === 'boolean') {
        const defaultValue = getNativeDefault(element.localName, key);
        if (element[key] !== defaultValue) {
            element[key] = defaultValue;
        }
    } else if (isNative && typeof element[key] === 'string') {
        const keepsTextOfItsOwn =
            element[key] !== '' && element[key] === textBefore;
        if (keepsTextOfItsOwn) {
            element[key] = '';
        }
    } else if (!hadAttribute) {
        element[key] = undefined;
    }
}

/**
 * Gives an element its properties. Functions named like `onMyEvent` are
 * added as listeners for `myEvent`, and also for the native event of that
 * name when there is one, such as `keydown` for `onKeyDown`. Everything else
 * is set as a property, so that objects and functions arrive as they are.
 *
 * @param element - the element to update
 * @param props - the properties and event listeners to give it
 */
export function applyProps(
    element: HTMLElement,
    props: Record<string, any>
): void {
    const previous = appliedProps.get(element);
    if (!element || previous === props) {
        return;
    }

    const previousEntries = Object.entries(previous ?? {});
    for (const [key, value] of previousEntries) {
        if (isEventListener(value, key)) {
            for (const name of getEventNames(element, key)) {
                element.removeEventListener(name, value);
            }
        } else if (!Object.hasOwn(props, key)) {
            clearProperty(element, key);
        }
    }

    for (const [key, value] of Object.entries(props)) {
        if (isEventListener(value, key)) {
            for (const name of getEventNames(element, key)) {
                element.addEventListener(name, value);
            }
        } else {
            element[key] = value;
        }
    }

    appliedProps.set(element, props);
}

function declares(prototype: object, key: string): boolean {
    for (
        let current = prototype;
        current && current !== HTMLElement.prototype;
        current = Object.getPrototypeOf(current)
    ) {
        if (Object.hasOwn(current, key)) {
            return true;
        }
    }

    return false;
}

const isListenerWithoutStencilCaptureSuffix = (value: unknown, key: string) =>
    isEventListener(value, key) && !key.endsWith('Capture');

function getOwnProps(
    name: string,
    props: Record<string, any>
): Record<string, any> {
    const prototype = customElements.get(name)?.prototype;
    if (!prototype) {
        return {};
    }

    return Object.fromEntries(
        Object.entries(props).filter(
            ([key, value]) =>
                isListenerWithoutStencilCaptureSuffix(value, key) ||
                declares(prototype, key)
        )
    );
}

function createComponentView(
    name: string,
    props: Record<string, any>
): ComponentView {
    return {
        name: name,
        props: props,
        ownProps: getOwnProps(name, props),
        ref: (element) => applyProps(element, props),
    };
}

const knownNativeNames = new Map<string, boolean>();

const isNativeElement = (name: unknown): boolean => {
    if (typeof name !== 'string' || !/^[a-z][a-z0-9]*$/i.test(name)) {
        return false;
    }

    if (!knownNativeNames.has(name)) {
        knownNativeNames.set(
            name,
            Object.prototype.toString.call(document.createElement(name)) !==
                '[object HTMLUnknownElement]'
        );
    }

    return knownNativeNames.get(name);
};

/**
 * @param column - the column to check
 * @returns `true` when the column renders its values with a component that
 * the browser knows about
 */
export function hasUsableComponent(column: Column): boolean {
    const name = column.component?.name;
    if (!name) {
        return false;
    }

    if (isNativeElement(name) || customElements.get(name)) {
        return true;
    }

    warnOnce(
        warnedColumns,
        column,
        `the custom element <${name}> for column "${String(column.field)}" is not registered. The value is shown as text until it is.`
    );

    return false;
}

/**
 * @param column - the column the value belongs to
 * @param value - the value to show in a cell of that column
 * @returns the text to show. An object that has no text form gives an empty
 * text, and one warning per column
 */
export function toCellText(column: Column, value: unknown): string {
    if (!hasTextForm(value)) {
        const advice = column.formatter
            ? 'Let the `formatter` of the column return text, or give the column a `component`.'
            : 'Give the column a `formatter` that returns text, or a `component`.';
        warnOnce(
            columnsWithObjectValues,
            column,
            `a value of column "${String(column.field)}" is an object that cannot be shown as text, so its cell is empty. ${advice}`
        );
    }

    return toText(value);
}

/**
 * @param column - the column the aggregate belongs to
 * @param value - the aggregate to show under that column
 * @returns the text to show. An object that has no text form gives an empty
 * text, and one warning per column
 */
export function toAggregateText(column: Column, value: unknown): string {
    if (!hasTextForm(value)) {
        warnOnce(
            columnsWithObjectAggregates,
            column,
            `the aggregate of column "${String(column.field)}" is an object that cannot be shown as text, so it is shown as empty. ${getAggregateAdvice(column)}`
        );
    }

    return toText(value);
}

function getAggregateAdvice(column: Column): string {
    const isFormatted = formatsTotal(column);
    if (isFormatted && column.aggregator) {
        return 'Let the `formatter` of the column return text for the total, which it gets without a row.';
    }

    if (isFormatted) {
        return 'Let the `formatter` of the column return text for the value in `aggregates`, which it gets without a row, or give text or a number as its `value`.';
    }

    if (column.aggregator) {
        return 'Let the `aggregator` of the column return text or a number.';
    }

    return 'Give text or a number as its `value` in `aggregates`.';
}

/**
 * @param column - the column to check
 * @returns `true` when what a cell of the column shows can depend on other
 * fields of its row than the one of the column
 */
export function readsTheWholeRow(column: Column): boolean {
    return !!column.formatter || !!column.component?.propsFactory;
}

/**
 * @param column - the column the cell belongs to
 * @param row - the data of the row the cell belongs to
 * @returns what the cell shows
 */
export function createCellView(column: Column, row: RowData): CellView {
    const rawValue = row[column.field];
    const value = column.formatter ? column.formatter(rawValue, row) : rawValue;

    if (!column.component?.name) {
        return { rawValue: rawValue, text: toCellText(column, value) };
    }

    if (!hasUsableComponent(column)) {
        return {
            rawValue: rawValue,
            text: toText(value),
            missingComponent: column.component.name,
        };
    }

    return {
        rawValue: rawValue,
        component: createComponentView(column.component.name, {
            ...column.component.props,
            ...column.component.propsFactory?.(row),
            field: column.field,
            value: value,
            data: row,
        }),
    };
}

/**
 * @param column - a column with a component in its header
 * @returns the component to render in the header
 */
export function createHeaderView(column: Column): ComponentView {
    return createComponentView(column.headerComponent.name, {
        ...column.headerComponent.props,
        ...column.headerComponent.propsFactory?.(null),
    });
}
