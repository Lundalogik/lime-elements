import { globalConfig } from '../../global/config';
import { Layout } from './layout';

/**
 * Name of the feature switch that makes `limel-table` draw `limel-table-next`
 */
export const NEW_TABLE_SWITCH = 'useNewLimelTable';

const CLASSES_SET_BY_THE_TABLE = [
    'has-low-density',
    'has-pagination-on-top',
    'has-aggregation',
    'has-pagination',
    'has-selection',
];

const CLASSES_OF_THE_TABLE_STATE = new Set([
    'has-aggregation',
    'has-pagination',
    'has-selection',
]);

const CLASSES_SET_BY_STENCIL = new Set(['hydrated']);

export const isNewTableSwitchedOn = (): boolean =>
    globalConfig.featureSwitches?.[NEW_TABLE_SWITCH] === true;

/**
 * Classes to give `limel-table-next`: the ones a consumer has put on
 * `limel-table`, such as `has-interactive-rows`, and the ones the props
 * call for. Classes copied from the new table are not given back to it,
 * so that removing them from `limel-table` cannot remove them from the
 * new table.
 *
 * @param host - the `limel-table` element
 * @param copiedClasses - classes copied onto `limel-table` from the new table
 * @param props - the props of `limel-table`
 * @param props.layout - the `layout` of `limel-table`
 * @param props.paginationLocation - the `paginationLocation` of `limel-table`
 */
export const getClassesForTable = (
    host: HTMLElement,
    copiedClasses: ReadonlySet<string>,
    props: { layout: Layout; paginationLocation: 'top' | 'bottom' }
): Record<string, boolean> => {
    const classes: Record<string, boolean> = {};
    for (const name of host.classList) {
        const isFromConsumer =
            !CLASSES_SET_BY_STENCIL.has(name) &&
            !CLASSES_OF_THE_TABLE_STATE.has(name) &&
            !copiedClasses.has(name);
        if (isFromConsumer) {
            classes[name] = true;
        }
    }

    if (props.layout === 'lowDensity') {
        classes['has-low-density'] = true;
    }

    if (props.paginationLocation === 'top') {
        classes['has-pagination-on-top'] = true;
    }

    return classes;
};

/**
 * Copies the classes `limel-table-next` has put on itself onto
 * `limel-table`, which consumers style on. Only classes copied before are
 * removed again, so a consumer's own class stays.
 *
 * @param table - the `limel-table-next` element
 * @param host - the `limel-table` element
 * @param copiedClasses - classes copied so far, kept up to date
 */
export const copyClassesFromTable = (
    table: HTMLElement,
    host: HTMLElement,
    copiedClasses: Set<string>
): void => {
    for (const name of CLASSES_SET_BY_THE_TABLE) {
        const isOnTable = table.classList.contains(name);
        if (isOnTable && !host.classList.contains(name)) {
            host.classList.add(name);
            copiedClasses.add(name);
        } else if (!isOnTable && copiedClasses.has(name)) {
            host.classList.remove(name);
            copiedClasses.delete(name);
        }
    }
};
