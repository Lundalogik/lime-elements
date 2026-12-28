import {
    Column,
    ColumnAggregate,
    ColumnAggregatorType,
    RowData,
} from '../table/table.types';
import { isEmpty, toNumber } from './values';
import { warnOnce } from './warn';

const AVERAGE_DECIMALS = 2;

const warnedColumns = new WeakSet<Column>();
const columnsWithFailingFormatters = new WeakSet<Column>();

const toNumbers = (values: unknown[]) =>
    values
        .map((value) => toNumber(value))
        .filter((value) => value !== undefined);

const sum = (values: unknown[]) =>
    toNumbers(values).reduce((total, value) => total + value, 0);

const average = (values: unknown[]) => {
    const numbers = toNumbers(values);
    if (numbers.length === 0) {
        return 0;
    }

    return Number.parseFloat(
        (sum(numbers) / numbers.length).toFixed(AVERAGE_DECIMALS)
    );
};

const extreme = (
    values: unknown[],
    pick: (first: number, second: number) => number
) => {
    const numbers = toNumbers(values);
    if (numbers.length === 0) {
        return;
    }

    let result = numbers[0];
    for (const value of numbers) {
        result = pick(result, value);
    }

    return result;
};

interface BuiltInAggregator {
    /**
     * Works out the total; `undefined` when there is nothing to show
     */
    aggregate: (values: unknown[]) => number | undefined;

    /**
     * `true` when the total is a value of the kind the column holds, so that
     * the `formatter` of the column can format it
     */
    isValueOfColumn: boolean;
}

const builtInAggregators: Record<ColumnAggregatorType, BuiltInAggregator> = {
    [ColumnAggregatorType.Average]: {
        aggregate: average,
        isValueOfColumn: true,
    },
    [ColumnAggregatorType.Maximum]: {
        aggregate: (values) => extreme(values, Math.max),
        isValueOfColumn: true,
    },
    [ColumnAggregatorType.Minimum]: {
        aggregate: (values) => extreme(values, Math.min),
        isValueOfColumn: true,
    },
    [ColumnAggregatorType.Sum]: {
        aggregate: sum,
        isValueOfColumn: true,
    },
    [ColumnAggregatorType.Count]: {
        aggregate: (values) => values.filter((value) => !isEmpty(value)).length,
        isValueOfColumn: false,
    },
};

function warnAboutUnknownAggregator(column: Column) {
    warnOnce(
        warnedColumns,
        column,
        `unknown aggregator "${String(column.aggregator)}" for column "${String(column.field)}". Nothing is shown for it.`
    );
}

/**
 * @param column - the column to check
 * @returns `true` when the total of the column is shown with the `formatter`
 * of the column. The result of an aggregator function and a count are not
 */
export function formatsTotal(column: Column): boolean {
    const { aggregator, formatter } = column;
    if (!formatter || typeof aggregator === 'function') {
        return false;
    }

    return !aggregator || !!builtInAggregators[aggregator]?.isValueOfColumn;
}

function formatTotal(column: Column, total: unknown): unknown {
    if (!formatsTotal(column)) {
        return total;
    }

    try {
        return column.formatter(total);
    } catch (error) {
        warnOnce(
            columnsWithFailingFormatters,
            column,
            `the \`formatter\` of column "${String(column.field)}" failed for the total of the column, so the total is shown without formatting. A total has no row, so the formatter gets the total alone.`,
            error
        );

        return total;
    }
}

/**
 * @param columns - the columns of the table
 * @param aggregates - the aggregate values given to the table
 * @returns `true` when at least one column shows an aggregated value
 */
export function hasAggregation(
    columns: Column[],
    aggregates?: ColumnAggregate[] | null
): boolean {
    return columns.some(
        (column) =>
            !!column.aggregator ||
            !!aggregates?.some((aggregate) => aggregate.field === column.field)
    );
}

/**
 * @param column - the column to aggregate
 * @param rows - all rows of the table
 * @param aggregates - the aggregate values given to the table
 * @returns the value to show for the column in the aggregates row. A sum,
 * an average, a minimum, a maximum and a value from `aggregates` are formatted
 * with the `formatter` of the column, which gets no row. A count and the
 * result of an aggregator function are returned as they are
 */
export function getAggregatedValue(
    column: Column,
    rows: RowData[],
    aggregates?: ColumnAggregate[] | null
): unknown {
    const aggregator = column.aggregator;
    if (typeof aggregator === 'function') {
        return aggregator(
            column,
            rows.map((row) => row[column.field]),
            rows
        );
    }

    if (aggregator) {
        if (!Object.hasOwn(builtInAggregators, aggregator)) {
            warnAboutUnknownAggregator(column);

            return;
        }

        const total = builtInAggregators[aggregator].aggregate(
            rows.map((row) => row[column.field])
        );

        return total === undefined ? undefined : formatTotal(column, total);
    }

    const aggregate = aggregates?.find((item) => item.field === column.field);
    if (!aggregate) {
        return;
    }

    return formatTotal(column, aggregate.value);
}
