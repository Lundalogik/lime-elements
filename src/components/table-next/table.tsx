import {
    Component,
    h,
    Prop,
    Watch,
    EventEmitter,
    Event,
    Host,
    State,
    forceUpdate,
} from '@stencil/core';
import { isEqual } from 'lodash-es';
import {
    Column,
    TableParams,
    ColumnSorter,
    ColumnAggregate,
    RowData,
    RowReorderEvent,
    TableScrollPosition,
} from '../table/table.types';
import { Layout } from '../table/layout';
import { Selection } from './selection';
import { Grid } from './grid';
import {
    CellView,
    ComponentView,
    createCellView,
    createHeaderView,
    readsTheWholeRow,
    toAggregateText,
} from './cells';
import { describeSorting, getNextSorting, sortRows } from './sorting';
import { getAggregatedValue, hasAggregation } from './aggregation';
import { warn, warnOnce } from './warn';
import {
    createReorderEvent,
    moveItem,
    trackDrag,
    trackPointer,
} from './reorder';
import { isHidden, ScrollRestore } from './restore-scroll';
import { DragToReorder, ReorderEvent } from '../../util/drag-to-reorder';
import { Languages } from '../date-picker/date.types';
import { GoToPageEvent } from '../pagination/pagination.types';
import translate from '../../global/translations';

const FIRST_PAGE = 1;
const MIN_COLUMN_WIDTH = 40;
const DEFAULT_ROOT_FONT_SIZE = 16;
const HOVER_PAUSE_AFTER_SCROLL = 150;

const ARIA_SORT = {
    ASC: 'ascending',
    DESC: 'descending',
} as const;

const getRowId = (row: RowData) => row?.id ?? row;

type CellViewCache = WeakMap<Column, WeakMap<object, CellView>>;

interface TotalCell {
    key: string;
    class?: string;
    column?: Column;
    text?: string;
}

const getViewsOfColumn = (cache: CellViewCache, column: Column) => {
    let views = cache.get(column);
    if (!views) {
        views = new WeakMap();
        cache.set(column, views);
    }

    return views;
};

const toWidthStyle = (
    widthInRem: number | undefined
): Record<string, string> => {
    if (!widthInRem) {
        return {};
    }

    const width = `${widthInRem}rem`;

    return { width: width, minWidth: width, maxWidth: width };
};

const getUntransformedPixels = (
    element: Element,
    property: 'width' | 'marginLeft'
): number => Number.parseFloat(getComputedStyle(element)[property]) || 0;

const getSpaceBeforeTable = (table: HTMLTableElement): number =>
    getUntransformedPixels(table, 'marginLeft');

const getColumnKey = (column: Column): string =>
    JSON.stringify([String(column.field), column.title]);

const getRowKey = (row: RowData, index: number): string =>
    row.id === undefined || row.id === null
        ? `position:${index}`
        : `id:${typeof row.id}:${String(row.id)}`;

const isOnTitleOf = (header: HTMLElement, target: Node): boolean => {
    const title = header.firstElementChild;
    if (target === header || target === title) {
        return true;
    }

    return [...title.children].some(
        (child) => child.matches('button, span') && child.contains(target)
    );
};

const canChangeInPlace = (value: unknown): boolean =>
    typeof value === 'object' && value !== null;

/**
 * The table of `limel-table`, drawn on a native `<table>` without Tabulator.
 *
 * Temporary: `limel-table` draws this component instead of its Tabulator
 * table when the feature switch `useNewLimelTable` is on. Once the switch is
 * removed, this becomes `limel-table` itself. Use `limel-table`, not this.
 *
 * To see the examples of `limel-table` drawn with it, run
 * `localStorage.setItem('useNewLimelTable', 'true')` and reload the page.
 * The examples here show what only this table can do, whatever the switch is.
 *
 * @exampleComponent limel-example-table-formatted-totals
 * @exampleComponent limel-example-table-keyboard
 * @private
 */
@Component({
    tag: 'limel-table-next',
    styleUrl: 'table.scss',
    shadow: true,
})
export class Table {
    /**
     * Data to be displayed in the table. Provide a stable `id` on each row to keep
     * scroll position, focus, and selections intact across updates.
     *
     * To change a row, give a new object for it. A cell can keep showing
     * its old content when its row object is changed in place.
     */
    @Prop()
    public data: object[] = [];

    /**
     * Columns used to display the data
     */
    @Prop()
    public columns: Column[] = [];

    /**
     * Set to either `local` or `remote` to change how the table handles the
     * loaded data. When in `local` mode, all sorting and pagination will be
     * done locally with the data given. When in `remote` mode, the consumer
     * is responsible to give the table new data when a `load` event occurs
     */
    @Prop({ reflect: true })
    public mode: 'local' | 'remote' = 'local';

    /**
     * Defines the layout of the table, based on how width of the columns are calculated.
     *
     * - `default`: makes columns as wide as their contents.
     * - `stretchLastColumn`: makes columns as wide as their contents, stretch the last column to fill up the remaining table width.
     * - `stretchColumns`: stretches all columns to fill the available width when possible.
     * - `lowDensity`: makes columns as wide as their contents, and creates a low density and airy layout.
     */
    @Prop({ reflect: true })
    public layout: Layout;

    /**
     * Number of rows per page. A table in `local` mode without a `pageSize`
     * draws all its rows, so give a table with many rows a `pageSize`.
     */
    @Prop({ reflect: true })
    public pageSize: number;

    /**
     * The number of total rows available for the data. In `remote` mode, `0`
     * also means that the number is not known yet: the table then keeps the
     * page it is on, and does not go back to the first one.
     */
    @Prop({ reflect: true })
    public totalRows: number;

    /**
     * The columns to sort by. Rows are ordered by the last item first, and
     * by the items before it where values are equal.
     *
     * A table in `remote` mode goes to the first page when this changes,
     * unless a new `page` is given together with it.
     */
    @Prop()
    public sorting: ColumnSorter[] = [];

    /**
     * Active row in the table
     */
    @Prop({ mutable: true })
    public activeRow: RowData;

    /**
     * Set to `true` to enable reordering of the columns by dragging them
     */
    @Prop({ reflect: true })
    public movableColumns: boolean;

    /**
     * Set to `true` to enable reordering of the rows by dragging them.
     * A drag handle will be rendered at the start of each row.
     * Listen for the `reorder` event and update the `data` prop accordingly —
     * the table will not persist the new order on its own.
     */
    @Prop({ reflect: true })
    public movableRows: boolean;

    /**
     * Set to `false` to disable column sorting through header interactions.
     * Programmatic sorting through the `sorting` prop and `sort` event remains available.
     */
    @Prop({ reflect: true })
    public sortableColumns: boolean = true;

    /**
     * Set to `true` to trigger loading animation
     */
    @Prop({ reflect: true })
    public loading: boolean = false;

    /**
     * The page to show
     */
    @Prop({ reflect: true })
    public page: number = FIRST_PAGE;

    /**
     * A message to display when the table has no data
     */
    @Prop()
    public emptyMessage: string;

    /**
     * Column aggregates to be displayed in the table. A column that has its
     * own `aggregator` shows that instead of the value given here.
     *
     * A value given here, and a sum, average, minimum or maximum that the
     * table works out, is shown with the `formatter` of its column. The
     * formatter gets the total alone, without a row. A count, and what an
     * aggregator function returns, is shown as it is.
     */
    @Prop()
    public aggregates: ColumnAggregate[];

    /**
     * Enables row selection
     */
    @Prop({ reflect: true })
    public selectable: boolean;

    /**
     * Selected data. Requires `selectable` to be true.
     */
    @Prop()
    public selection: object[];

    /**
     * Defines the language for translations.
     *
     * Defaults to the `defaultLanguage` of `limel-config`, then to the language
     * of the page, then to English.
     */
    @Prop({ reflect: true })
    public language?: Languages;

    /**
     * Location of the pagination controls.
     * - `top`: Display pagination controls at the top of the table
     * - `bottom`: Display pagination controls at the bottom of the table (default)
     */
    @Prop({ reflect: true })
    public paginationLocation: 'top' | 'bottom' = 'bottom';

    /**
     * Where to scroll to when the first rows are shown. Changing it later
     * does nothing, and a scroll by the user before that wins.
     */
    @Prop()
    public scrollPosition?: TableScrollPosition;

    /**
     * Emitted when `mode` is `local` the data is sorted
     */
    @Event()
    public sort: EventEmitter<ColumnSorter[]>;

    /**
     * Emitted when a new page has been set
     */
    @Event()
    public changePage: EventEmitter<number>;

    /**
     * Emitted when `mode` is `remote` and the table is loading new data,
     * also once when the table is created. The consumer is responsible for
     * giving the table new data
     */
    @Event()
    public load: EventEmitter<TableParams>;

    /**
     * Emitted when a row is activated. A click on the active row deactivates
     * it, and emits `null`
     */
    @Event()
    public activate: EventEmitter<object>;

    /**
     * Emitted when the columns have been changed
     */
    @Event()
    public changeColumns: EventEmitter<Column[]>;

    /**
     * Emitted when a row has been reordered via drag-and-drop.
     * The event detail describes which row was moved and where it was placed.
     * The consumer is responsible for updating the `data` prop to reflect the
     * new order; otherwise the next render will revert the row to its original
     * position.
     */
    @Event()
    public reorder: EventEmitter<RowReorderEvent<unknown>>;

    /**
     * Emitted when the row selection has been changed
     */
    @Event()
    public select: EventEmitter<object[]>;

    /**
     * Emitted when the select all rows state is toggled
     */
    @Event()
    public selectAll: EventEmitter<boolean>;

    /**
     * Emitted when the table has been scrolled, or has gone to the top for
     * a new page or sorting
     */
    @Event()
    public changeScrollPosition: EventEmitter<TableScrollPosition>;

    @State()
    private currentPage = FIRST_PAGE;

    @State()
    private currentSorting: ColumnSorter[] = [];

    @State()
    private orderedColumns: Column[] = [];

    @State()
    private columnWidths: Record<string, number> = {};

    private widthsHeldWhileLoading: Record<string, number> = {};
    private hasNewRowsToRender = false;

    private grid?: Grid;
    private rowSelection: Selection;
    private currentLoad: TableParams;
    private renderedColumns: Column[] = [];
    private renderedRows: RowData[] = [];
    private stopPointerTracking?: () => void;
    private hadFocus = false;
    private rowIdsWhenPressed: unknown[] = [];
    private changedProps: {
        mode?: boolean;
        page?: boolean;
        sorting?: boolean;
    } = {};
    private scrollContainer: HTMLElement;
    private lastScrollTop = 0;
    private scrollEndTimer?: ReturnType<typeof setTimeout>;
    private totalsElement?: HTMLElement;
    private totalsObserver?: ResizeObserver;
    private observedTotals: Element[] = [];
    private sortedRows: {
        data: RowData[];
        sorting: ColumnSorter[];
        rows: RowData[];
    };
    private aggregatedValues: {
        data: RowData[];
        aggregates: ColumnAggregate[];
        values: WeakMap<Column, unknown>;
    };
    private ignoreClick = false;
    private bodyElement?: HTMLElement;
    private rowReorder?: DragToReorder;
    private cellViews: CellViewCache = new WeakMap();
    private readonly warnedAbout = new Set<string>();
    private readonly awaitedComponents = new Set<string>();
    private readonly headerViews = new WeakMap<Column, ComponentView>();
    private readonly scrollRestore = new ScrollRestore(() =>
        this.emitScrollPositionUnlessHidden()
    );

    public componentWillLoad() {
        this.warnOnConflictingMovableAndSortable();
        this.currentPage = this.getPage();
        this.currentSorting = this.sorting ?? [];
        this.orderedColumns = this.columns ?? [];
        this.initSelection();
    }

    public componentWillRender() {
        this.followChangedProps();
        this.leavePageThatNoLongerExists();
        this.hadFocus = !!this.grid?.hasFocus();
    }

    public componentDidRender() {
        this.renderedColumns = this.orderedColumns;
        this.followRenderedRows();
        this.hasNewRowsToRender = false;
        this.keepOneStopInTabOrder();
        this.giveFocusBack();
        this.setUpRowReorder();
        this.keepTotalsBelowTheirColumns();
        this.restoreScrollPosition();
    }

    private followRenderedRows() {
        const rows = this.getRows();
        const isSameOrder =
            rows.length === this.renderedRows.length &&
            rows.every(
                (row, index) =>
                    getRowId(row) === getRowId(this.renderedRows[index])
            );
        if (!isSameOrder) {
            this.forgetRange();
        }

        this.renderedRows = rows;
    }

    public connectedCallback() {
        this.setUpRowReorder();
        this.keepTotalsBelowTheirColumns();
        this.grid?.observe();
        this.scrollRestore.resume();
    }

    public disconnectedCallback() {
        this.grid?.disconnect();
        this.rowReorder?.teardown();
        this.stopPointerTracking?.();
        this.allowHoverEffects();
        this.totalsObserver?.disconnect();
        this.observedTotals = [];
        this.scrollRestore.pause();
    }

    public componentDidLoad() {
        if (this.isRemoteMode()) {
            this.requestLoad();

            return;
        }

        this.emitSort();
    }

    public componentShouldUpdate(
        _newValue: unknown,
        _oldValue: unknown,
        propName: string
    ) {
        return propName !== 'scrollPosition';
    }

    @Watch('page')
    protected pageChanged() {
        this.changedProps.page = true;
    }

    @Watch('mode')
    protected modeChanged() {
        this.changedProps.mode = true;
    }

    private followChangedProps() {
        const {
            mode: hasNewMode,
            page: hasNewPage,
            sorting: hasNewSortingProp,
        } = this.changedProps;
        this.changedProps = {};

        const sorting = this.sorting ?? [];
        const hasNewSorting =
            hasNewSortingProp &&
            !isEqual(
                describeSorting(sorting),
                describeSorting(this.currentSorting)
            );

        if (hasNewMode && this.isRemoteMode()) {
            this.startRemoteMode(hasNewSorting ? sorting : this.currentSorting);

            return;
        }

        if (hasNewSorting && hasNewPage && this.isRemoteMode()) {
            this.setSorting(sorting);
            this.currentPage = this.getPage();
            this.scrollToTop();
            this.requestLoadUnlessLeavingPage();

            return;
        }

        if (hasNewSorting) {
            this.applySorting(sorting);
        }

        if (hasNewPage) {
            this.followPage();
        }
    }

    private startRemoteMode(sorting: ColumnSorter[]) {
        this.setSorting(sorting);
        this.currentPage = this.getPage();
        this.currentLoad = undefined;
        this.scrollToTop();
        this.requestLoadUnlessLeavingPage();
    }

    private followPage() {
        const page = this.getPage();
        if (page === this.currentPage) {
            return;
        }

        this.currentPage = page;
        this.scrollToTop();

        if (this.isRemoteMode()) {
            this.requestLoadUnlessLeavingPage();
        } else if (page === this.getShownPage()) {
            this.changePage.emit(page);
        }
    }

    private requestLoadUnlessLeavingPage() {
        if (!this.isAboutToLeavePage()) {
            this.requestLoad();
        }
    }

    @Watch('loading')
    protected loadingChanged() {
        if (this.loading && !this.hasNewRowsToRender) {
            this.holdColumnWidths();
        }
    }

    @Watch('data')
    protected dataChanged(newValue: RowData[], oldValue: RowData[]) {
        const newData = newValue ?? [];
        const oldData = oldValue ?? [];
        const hasNewRows =
            newData.length !== oldData.length ||
            newData.some((row, index) => row !== oldData[index]);
        const isEmptiedWhileLoading = this.loading && newData.length === 0;
        if (hasNewRows && !isEmptiedWhileLoading) {
            this.widthsHeldWhileLoading = {};
            this.hasNewRowsToRender = newData.length > 0;
        }

        const oldRows = new Map(oldData.map((row) => [getRowId(row), row]));

        const keptViews: CellViewCache = new WeakMap();
        for (const row of newData) {
            const oldRow = oldRows.get(getRowId(row));
            if (oldRow) {
                this.keepCellViewsThatStillHold(keptViews, row, oldRow);
            }
        }

        this.cellViews = keptViews;

        const oldIds = this.getRowsBefore(oldData).map((row) => getRowId(row));
        const hasSameLength = newData.length === oldData.length;
        const hasSameOrder =
            hasSameLength &&
            this.getRows().every(
                (row, index) => getRowId(row) === oldIds[index]
            );
        if (hasSameOrder) {
            return;
        }

        this.forgetRange();

        const knownIds = new Set(oldIds);
        const hasSameRows =
            hasSameLength &&
            newData.every((row) => knownIds.has(getRowId(row)));
        if (!hasSameRows) {
            this.setSelection(this.selection);
        }
    }

    private getRowsBefore(oldData: RowData[]): RowData[] {
        if (this.isRemoteMode()) {
            return oldData;
        }

        const isCached =
            this.sortedRows?.data === oldData &&
            this.sortedRows.sorting === this.currentSorting;

        return isCached
            ? this.sortedRows.rows
            : sortRows(oldData, this.currentSorting);
    }

    private keepCellViewsThatStillHold(
        keptViews: CellViewCache,
        row: RowData,
        oldRow: RowData
    ) {
        const isSameObject = row === oldRow;
        if (!isSameObject && !isEqual(row, oldRow)) {
            return;
        }

        for (const column of this.orderedColumns) {
            const view = this.cellViews.get(column)?.get(oldRow);
            const canBeChangedInPlace =
                canChangeInPlace(view?.rawValue) ||
                (isSameObject && readsTheWholeRow(column));
            const isOutdated =
                canBeChangedInPlace ||
                !isEqual(row[column.field], view?.rawValue);
            if (view && !isOutdated) {
                getViewsOfColumn(keptViews, column).set(row, view);
            }
        }
    }

    @Watch('columns')
    protected columnsChanged(newValue: Column[], oldValue: Column[]) {
        const newColumns = newValue ?? [];
        const oldColumns = oldValue ?? [];
        const isSameAsBefore =
            newColumns.length === oldColumns.length &&
            newColumns.every((column, index) => column === oldColumns[index]);
        if (isSameAsBefore) {
            return;
        }

        this.orderedColumns = newColumns;
        const oldKeys = new Set(
            oldColumns.map((column) => getColumnKey(column))
        );
        this.widthsHeldWhileLoading = this.getHeldWidthsOf(
            newColumns.filter((column) => oldKeys.has(getColumnKey(column)))
        );
    }

    private getHeldWidthsOf(columns: Column[]): Record<string, number> {
        const widths: Record<string, number> = {};
        for (const column of columns) {
            const key = getColumnKey(column);
            if (this.widthsHeldWhileLoading[key] !== undefined) {
                widths[key] = this.widthsHeldWhileLoading[key];
            }
        }

        return widths;
    }

    @Watch('sorting')
    protected sortingChanged(
        newValue: ColumnSorter[],
        oldValue: ColumnSorter[]
    ) {
        const isSameAsBefore = isEqual(
            describeSorting(newValue ?? []),
            describeSorting(oldValue ?? [])
        );
        if (!isSameAsBefore) {
            this.changedProps.sorting = true;
        }
    }

    @Watch('selection')
    protected selectionChanged(newSelection: RowData[]) {
        this.setSelection(newSelection);
    }

    @Watch('selectable')
    protected selectableChanged() {
        this.initSelection();
    }

    @Watch('movableRows')
    @Watch('sortableColumns')
    protected warnOnConflictingMovableAndSortable() {
        if (!(this.movableRows && this.sortableColumns)) {
            return;
        }

        warnOnce(
            this.warnedAbout,
            'movableRows-with-sortableColumns',
            'combining `movableRows` with `sortableColumns` is not recommended. Sorting reorders the rows visually, so dragging a row to a new position will not match the underlying data order. Set `sortableColumns` to `false` when using `movableRows`.'
        );
    }

    private isRemoteMode(): boolean {
        return this.mode === 'remote';
    }

    private getData(): RowData[] {
        return this.data ?? [];
    }

    private getRows(): RowData[] {
        const data = this.getData();
        if (this.isRemoteMode()) {
            return data;
        }

        const isCached =
            this.sortedRows?.data === data &&
            this.sortedRows.sorting === this.currentSorting;
        if (!isCached) {
            this.sortedRows = {
                data: data,
                sorting: this.currentSorting,
                rows: sortRows(data, this.currentSorting),
            };
        }

        return this.sortedRows.rows;
    }

    private getPage(): number {
        if (this.page === undefined || this.page === null) {
            return FIRST_PAGE;
        }

        if (Number.isSafeInteger(this.page) && this.page >= FIRST_PAGE) {
            return this.page;
        }

        warnOnce(
            this.warnedAbout,
            `page:${this.page}`,
            `\`page\` has to be a whole number of at least ${FIRST_PAGE}, but is ${this.page}. The first page is shown.`
        );

        return FIRST_PAGE;
    }

    private getPageSize(): number | undefined {
        if (!this.pageSize && !Number.isNaN(this.pageSize)) {
            return;
        }

        if (Number.isSafeInteger(this.pageSize) && this.pageSize > 0) {
            return this.pageSize;
        }

        warnOnce(
            this.warnedAbout,
            `pageSize:${this.pageSize}`,
            `\`pageSize\` has to be a whole number above 0, but is ${this.pageSize}. All rows are shown without pages.`
        );
    }

    private getTotalRows(): number | undefined {
        if (this.totalRows === undefined || this.totalRows === null) {
            return;
        }

        if (Number.isSafeInteger(this.totalRows) && this.totalRows >= 0) {
            return this.totalRows;
        }

        warnOnce(
            this.warnedAbout,
            `totalRows:${this.totalRows}`,
            `\`totalRows\` has to be a whole number that is not negative, but is ${this.totalRows}. The number of rows counts as unknown.`
        );
    }

    private getScrollPosition(): TableScrollPosition | undefined {
        const position = this.scrollPosition;
        if (!position) {
            return;
        }

        if (Number.isFinite(position.top) && Number.isFinite(position.left)) {
            return position;
        }

        warnOnce(
            this.warnedAbout,
            'scrollPosition',
            '`scrollPosition` has to have a number for both `top` and `left`. It is not used.'
        );
    }

    private getRowsOnPage(): { rows: RowData[]; offset: number } {
        const rows = this.getRows();
        const pageSize = this.getPageSize();
        if (this.isRemoteMode() || !pageSize) {
            return { rows: rows, offset: 0 };
        }

        const offset = (this.getShownPage() - 1) * pageSize;

        return {
            rows: rows.slice(offset, offset + pageSize),
            offset: offset,
        };
    }

    /**
     * @returns how many rows there are in all, when that is known. A remote
     * table with a total of 0 does not know it yet, because consumers give 0
     * while they wait for the count
     */
    private getKnownTotal(): number | undefined {
        if (!this.isRemoteMode()) {
            return this.getData().length;
        }

        return this.getTotalRows() || undefined;
    }

    private getLastPage(): number | undefined {
        const pageSize = this.getPageSize();
        const total = this.getKnownTotal();
        if (!pageSize || total === undefined) {
            return;
        }

        return Math.max(FIRST_PAGE, Math.ceil(total / pageSize));
    }

    /**
     * @returns `true` when there is more than one page. While a remote table
     * does not know how many rows there are, a full page, or a page after
     * the first one, counts as a sign of more pages
     */
    private hasSeveralPages(): boolean {
        const lastPage = this.getLastPage();
        if (lastPage !== undefined) {
            return lastPage > FIRST_PAGE;
        }

        const pageSize = this.getPageSize();
        if (!pageSize) {
            return false;
        }

        return (
            this.currentPage > FIRST_PAGE || this.getData().length >= pageSize
        );
    }

    private getShownPage(): number {
        if (this.isRemoteMode()) {
            return this.currentPage;
        }

        const lastPage = this.getLastPage() ?? this.currentPage;

        return Math.min(Math.max(this.currentPage, FIRST_PAGE), lastPage);
    }

    private getTotalItems(): number | null {
        if (this.isWaitingToLeavePageThatNoLongerExists()) {
            return null;
        }

        return this.getKnownTotal() ?? null;
    }

    private isEmptyWithoutKnownTotal(): boolean {
        return (
            this.currentPage === FIRST_PAGE &&
            this.getKnownTotal() === undefined &&
            this.getData().length === 0 &&
            !this.loading
        );
    }

    private leavePageThatNoLongerExists() {
        if (!this.isAboutToLeavePage()) {
            return;
        }

        this.scrollRestore.stop();
        this.goToPage(this.getLastPage());
    }

    private isAboutToLeavePage(): boolean {
        return (
            this.isOnPageThatNoLongerExists() &&
            !this.isWaitingToLeavePageThatNoLongerExists()
        );
    }

    private isOnPageThatNoLongerExists(): boolean {
        const lastPage = this.getLastPage();

        return lastPage !== undefined && this.currentPage > lastPage;
    }

    private isWaitingToLeavePageThatNoLongerExists(): boolean {
        const isWaitingForRows = this.isRemoteMode()
            ? this.loading
            : this.getData().length === 0;

        return isWaitingForRows && this.isOnPageThatNoLongerExists();
    }

    private requestLoad() {
        const load: TableParams = {
            page: this.currentPage,
            sorters: this.getSortingToEmit(),
        };
        if (isEqual(this.currentLoad, load)) {
            return;
        }

        this.currentLoad = {
            page: load.page,
            sorters: load.sorters.map((sorter) => ({ ...sorter })),
        };
        this.load.emit(load);
    }

    private getSortingToEmit(): ColumnSorter[] {
        return this.currentSorting.map((sorter) => ({
            column:
                (this.columns ?? []).find(
                    (column) => column.field === sorter.column.field
                ) ?? sorter.column,
            direction: sorter.direction,
        }));
    }

    private emitSort() {
        if (this.currentSorting.length > 0) {
            this.sort.emit(this.getSortingToEmit());
        }
    }

    private setSorting(sorting: ColumnSorter[]) {
        this.currentSorting = sorting;
        this.forgetRange();
    }

    private applySorting(sorting: ColumnSorter[]) {
        this.setSorting(sorting);

        if (!this.isRemoteMode()) {
            this.emitSort();

            return;
        }

        const wasOnAnotherPage = this.currentPage !== FIRST_PAGE;
        this.currentPage = FIRST_PAGE;
        this.scrollToTop();
        if (wasOnAnotherPage) {
            this.changePage.emit(FIRST_PAGE);
        }

        this.requestLoad();
    }

    private isSortable(column: Column): boolean {
        return this.sortableColumns && (column.headerSort ?? true);
    }

    private readonly handleHeaderClick = (
        event: MouseEvent,
        column: Column
    ) => {
        if (this.ignoreClick) {
            return;
        }

        this.scrollRestore.stop();
        const keepOtherColumns = event.shiftKey || event.ctrlKey;
        this.applySorting(
            getNextSorting(this.currentSorting, column, keepOtherColumns)
        );
    };

    private readonly handleGoToPage = (event: CustomEvent<GoToPageEvent>) => {
        event.stopPropagation();
        const { page, reason } = event.detail;
        if (reason !== 'user' || page === this.currentPage) {
            return;
        }

        this.scrollRestore.stop();
        this.goToPage(page);
    };

    private goToPage(page: number) {
        this.currentPage = page;
        this.scrollToTop();
        this.changePage.emit(page);

        if (this.isRemoteMode()) {
            this.requestLoad();
        }
    }

    private keepTotalsBelowTheirColumns() {
        const cells = this.getCellsThatSizeTheTotals();
        const table = this.scrollContainer?.querySelector('table');
        const elements =
            this.totalsElement && cells.length > 0
                ? [this.totalsElement, this.scrollContainer, table, ...cells]
                : [];
        const isSame =
            elements.length === this.observedTotals.length &&
            elements.every(
                (element, index) => element === this.observedTotals[index]
            );
        if (isSame) {
            return;
        }

        this.totalsObserver?.disconnect();
        this.observedTotals = elements;
        if (elements.length === 0) {
            return;
        }

        this.totalsObserver ??= new ResizeObserver(() => this.layOutTotals());
        for (const element of elements.slice(1)) {
            this.totalsObserver.observe(element);
        }

        this.layOutTotals();
    }

    private getCellsThatSizeTheTotals() {
        return [
            ...(this.scrollContainer?.querySelectorAll<HTMLElement>(
                ':scope > table > tfoot > tr > td'
            ) ?? []),
        ];
    }

    private layOutTotals() {
        const totals = this.totalsElement;
        const scroller = this.scrollContainer;
        const table = scroller?.querySelector('table');
        if (!totals || !table) {
            return;
        }

        const widths = this.getCellsThatSizeTheTotals().map((cell) =>
            getUntransformedPixels(cell, 'width')
        );
        const spaceBeforeTable = getSpaceBeforeTable(table);
        const scrollbarWidth = scroller.offsetWidth - scroller.clientWidth;

        for (const [index, total] of [...totals.children].entries()) {
            (total as HTMLElement).style.width = `${widths[index] ?? 0}px`;
        }

        totals.style.setProperty(
            '--limel-table-space-before-totals',
            `${Math.max(spaceBeforeTable, 0)}px`
        );
        totals.style.setProperty(
            '--limel-table-space-after-totals',
            `${Math.max(scrollbarWidth, 0)}px`
        );
        this.scrollTotalsWithTable();
    }

    private readonly handleScroll = () => {
        this.scrollTotalsWithTable();
        this.pauseHoverEffects();
        if (this.scrollRestore.followScroll()) {
            this.emitScrollPositionUnlessHidden();
        }
    };

    private restoreScrollPosition() {
        if (!this.bodyElement?.firstElementChild) {
            return;
        }

        this.scrollRestore.start(
            this.scrollContainer,
            this.getScrollPosition()
        );
    }

    private emitScrollPositionUnlessHidden() {
        if (isHidden(this.scrollContainer)) {
            return;
        }

        const { scrollTop, scrollLeft } = this.scrollContainer;
        this.changeScrollPosition.emit({ top: scrollTop, left: scrollLeft });
    }

    private pauseHoverEffects() {
        const { scrollTop, dataset } = this.scrollContainer;
        if (scrollTop !== this.lastScrollTop) {
            this.lastScrollTop = scrollTop;
            dataset.scrolling = 'vertically';
        } else if (!dataset.scrolling) {
            dataset.scrolling = 'sideways';
        }

        clearTimeout(this.scrollEndTimer);
        this.scrollEndTimer = setTimeout(
            this.allowHoverEffects,
            HOVER_PAUSE_AFTER_SCROLL
        );
    }

    private readonly allowHoverEffects = () => {
        clearTimeout(this.scrollEndTimer);
        delete this.scrollContainer?.dataset.scrolling;
    };

    private readonly scrollTotalsWithTable = () => {
        if (this.totalsElement && this.scrollContainer) {
            this.totalsElement.scrollLeft = this.scrollContainer.scrollLeft;
        }
    };

    private scrollToTop() {
        if (!this.scrollContainer) {
            return;
        }

        const wasAtTop = this.scrollContainer.scrollTop === 0;
        this.scrollContainer.scrollTop = 0;
        if (!this.scrollRestore.hasStarted) {
            return;
        }

        this.scrollRestore.stop();
        if (wasAtTop) {
            queueMicrotask(() => this.emitScrollPositionUnlessHidden());
        }
    }

    private initSelection() {
        if (!this.selectable) {
            this.rowSelection = undefined;
            forceUpdate(this);

            return;
        }

        this.rowSelection = new Selection((index) =>
            getRowId(this.renderedRows[index])
        );
        this.setSelection(this.selection);
    }

    private setSelection(rows: RowData[] = []) {
        if (!this.rowSelection) {
            return;
        }

        const items = (rows ?? []).map((row) => getRowId(row));
        const current = this.rowSelection.items;
        const isUnchanged =
            current.length === items.length &&
            current.every((item, index) => item === items[index]);
        if (isUnchanged) {
            return;
        }

        this.rowSelection.items = items;
        forceUpdate(this);
    }

    private getSelectedRows(): RowData[] {
        const rows = new Map<unknown, RowData>();
        for (const row of [...(this.selection ?? []), ...this.getData()]) {
            rows.set(getRowId(row), row);
        }

        return this.rowSelection.items
            .map((item) => (typeof item === 'object' ? item : rows.get(item)))
            .filter((row) => !!row);
    }

    private isSelected(row: RowData): boolean {
        return !!this.rowSelection?.has(getRowId(row));
    }

    private toggleRowSelection(event: MouseEvent, index: number) {
        event.stopPropagation();
        event.preventDefault();

        this.changeSelection((selection) => {
            if (event.shiftKey) {
                selection.toggleSelectionFromLastIndex(index);
            } else {
                selection.toggleSelection(index);
            }
        });
    }

    private changeSelection(change: (selection: Selection) => void) {
        if (!this.rowSelection) {
            return;
        }

        change(this.rowSelection);
        forceUpdate(this);
        this.select.emit(this.getSelectedRows());
    }

    private readonly handleGridKeyDown = (event: KeyboardEvent) => {
        this.grid?.handleKeyDown(event);
    };

    private readonly handleGridKeyUp = (event: KeyboardEvent) => {
        this.grid?.handleKeyUp(event);
    };

    private forgetRange() {
        this.rowSelection?.forgetRanges();
    }

    private readonly handleSelectAll = (event: CustomEvent<boolean>) => {
        event.stopPropagation();
        event.preventDefault();

        const selectAll = event.detail;
        const newSelection = selectAll ? [...this.getRows()] : [];
        this.setSelection(newSelection);
        this.select.emit(newSelection);
        this.selectAll.emit(selectAll);
    };

    private isActiveRow(row: RowData): boolean {
        return !!this.activeRow && getRowId(this.activeRow) === getRowId(row);
    }

    private readonly handleBodyClick = (event: MouseEvent) => {
        const target = event.target as HTMLElement;
        const rowElement = this.getRowElementAround(target);
        if (this.ignoreClick || !rowElement?.dataset.index) {
            return;
        }

        const index = Number(rowElement.dataset.index);
        const cell = [...rowElement.children].find((child) =>
            child.contains(target)
        );
        if (cell?.classList.contains('drag')) {
            event.stopPropagation();
            event.preventDefault();

            return;
        }

        if (cell?.classList.contains('select')) {
            this.toggleRowSelection(event, index);

            return;
        }

        if (event.defaultPrevented) {
            return;
        }

        this.toggleActiveRow(this.renderedRows[index]);
    };

    private getRowElementAround(element: HTMLElement): HTMLElement | null {
        let rowElement = element.closest?.('tr') ?? null;
        while (rowElement && rowElement.parentElement !== this.bodyElement) {
            rowElement = rowElement.parentElement.closest('tr');
        }

        return rowElement;
    }

    private toggleActiveRow(row: RowData) {
        this.activeRow = this.isActiveRow(row) ? null : row;
        this.activate.emit(this.activeRow);
    }

    private keepOneStopInTabOrder() {
        const table = this.scrollContainer?.querySelector('table');
        if (!table) {
            return;
        }

        if (this.grid?.table !== table) {
            this.grid?.disconnect();
            this.grid = new Grid(table, {
                getRowId: (index) => getRowId(this.renderedRows[index]),
                isActiveRow: (index) =>
                    this.isActiveRow(this.renderedRows[index]),
                activateRow: (index) =>
                    this.toggleActiveRow(this.renderedRows[index]),
                toggleRow: (index) =>
                    this.changeSelection((selection) =>
                        selection.toggleSelection(index)
                    ),
                extendRange: (from, to) =>
                    this.changeSelection((selection) =>
                        selection.extendRange(from, to)
                    ),
                endRange: () => this.rowSelection?.endRange(),
                getViewportHeight: () => table.parentElement.clientHeight,
            });
        }

        this.grid.sync();
    }

    private giveFocusBack() {
        const hasLostFocus =
            this.hadFocus &&
            !this.grid.hasFocus() &&
            document.activeElement === document.body;
        if (hasLostFocus) {
            this.grid.restoreFocus();
        }
    }

    private readonly handleBodyMouseDown = (event: MouseEvent) => {
        const target = event.target as HTMLElement;
        if (event.shiftKey && target.closest?.('td.select')) {
            event.preventDefault();
        }
    };

    private setUpRowReorder() {
        if (!this.movableRows || !this.bodyElement) {
            this.rowReorder?.teardown();

            return;
        }

        this.rowReorder ??= new DragToReorder({
            draggable: 'tr[data-reorder-id]',
            revertDrop: true,
            onReorder: this.handleRowReorder,
        });
        this.rowReorder.setup(this.bodyElement, 'vertical');
    }

    private readonly handleBodyPointerDown = () => {
        this.rowIdsWhenPressed = this.getRowsOnPage().rows.map((row) =>
            getRowId(row)
        );
    };

    private readonly handleRowReorder = ({
        fromIndex,
        toIndex,
    }: ReorderEvent) => {
        const { rows } = this.getRowsOnPage();
        const hasSameRows =
            rows.length === this.rowIdsWhenPressed.length &&
            rows.every(
                (row, index) => getRowId(row) === this.rowIdsWhenPressed[index]
            );
        if (!hasSameRows) {
            this.putRowElementsInRenderedOrder();

            return;
        }

        const reorder = createReorderEvent(rows, fromIndex, toIndex);
        if (reorder) {
            this.reorder.emit(reorder);
        }
    };

    private putRowElementsInRenderedOrder() {
        const elements = [
            ...this.bodyElement.querySelectorAll<HTMLElement>(
                ':scope > tr[data-index]'
            ),
        ].sort(
            (first, second) =>
                Number(first.dataset.index) - Number(second.dataset.index)
        );
        this.bodyElement.prepend(...elements);
    }

    private startColumnDrag(event: PointerEvent, column: Column) {
        const source = event.currentTarget as HTMLElement;
        const isOnTitle = isOnTitleOf(source, event.target as Node);
        if (!isOnTitle || event.button !== 0) {
            return;
        }

        const targets = [
            ...source.parentElement.querySelectorAll<HTMLElement>(
                ':scope > th[data-index]'
            ),
        ];

        const columnsAtStart = this.orderedColumns;

        this.stopPointerTracking?.();
        this.stopPointerTracking = trackDrag({
            event: event,
            source: source,
            targets: targets,
            scroller: this.scrollContainer,
            onDrop: (dropIndex) => {
                this.ignoreNextClick();
                const canStillMove =
                    this.movableColumns &&
                    this.orderedColumns === columnsAtStart;
                if (canStillMove) {
                    this.moveColumn(column, dropIndex);
                }
            },
        });
    }

    private ignoreNextClick() {
        this.ignoreClick = true;
        setTimeout(() => {
            this.ignoreClick = false;
        }, 0);
    }

    private moveColumn(column: Column, dropIndex: number) {
        const columns = moveItem(
            this.orderedColumns,
            this.orderedColumns.indexOf(column),
            dropIndex
        );
        if (!columns) {
            return;
        }

        this.orderedColumns = columns;
        this.changeColumns.emit([...columns]);
    }

    private startColumnResize(event: PointerEvent, column: Column) {
        if (event.button !== 0) {
            return;
        }

        event.preventDefault();
        event.stopPropagation();
        this.stopPointerTracking?.();

        const header = (event.currentTarget as HTMLElement).closest('th');
        const position = [...header.parentElement.children].indexOf(header) + 1;
        const cells = this.scrollContainer.querySelectorAll<HTMLElement>(
            `:scope > table > * > tr > :nth-child(${position})`
        );
        const startWidth = header.getBoundingClientRect().width;
        const startPosition = event.clientX;
        const rootFontSize = this.getRootFontSize();
        const widthsHeldAtStart = this.widthsHeldWhileLoading;
        let width: number | undefined;
        const removePreview = () => {
            const key = getColumnKey(column);
            const setStyle = (style: Record<string, string>) => {
                for (const cell of cells) {
                    Object.assign(cell.style, {
                        width: '',
                        minWidth: '',
                        maxWidth: '',
                        ...style,
                    });
                }
            };

            setStyle(toWidthStyle(this.columnWidths[key]));
            const isHeldFromBeforeThePreview =
                this.widthsHeldWhileLoading === widthsHeldAtStart &&
                widthsHeldAtStart[key] !== undefined;
            if (this.loading && !isHeldFromBeforeThePreview) {
                this.holdColumnWidths();
            } else if (!this.loading) {
                delete this.widthsHeldWhileLoading[key];
            }

            setStyle(this.getWidthStyles([column]).get(column));
        };

        const stopListening = trackPointer(
            event,
            (pointer) => {
                width = Math.max(
                    MIN_COLUMN_WIDTH,
                    startWidth + pointer.clientX - startPosition
                );
                const style = toWidthStyle(width / rootFontSize);
                for (const cell of cells) {
                    Object.assign(cell.style, style);
                }
            },
            (pointer) => {
                this.stopPointerTracking = undefined;
                if (pointer.type !== 'pointerup' || width === undefined) {
                    removePreview();

                    return;
                }

                this.columnWidths = {
                    ...this.columnWidths,
                    [getColumnKey(column)]: width / rootFontSize,
                };
            }
        );
        this.stopPointerTracking = () => {
            stopListening();
            removePreview();
        };
    }

    private fitColumnToContent(column: Column) {
        const key = getColumnKey(column);
        const widths = { ...this.columnWidths };
        delete widths[key];
        delete this.widthsHeldWhileLoading[key];
        this.columnWidths = widths;
    }

    private getRootFontSize(): number {
        return (
            Number.parseFloat(
                getComputedStyle(document.documentElement).fontSize
            ) || DEFAULT_ROOT_FONT_SIZE
        );
    }

    private getWidthStyles(
        columns: Column[]
    ): Map<Column, Record<string, string>> {
        return new Map(
            columns.map((column) => {
                const key = getColumnKey(column);
                const width = this.columnWidths[key];
                const heldWidth = this.widthsHeldWhileLoading[key];
                if (!width && heldWidth) {
                    return [column, { minWidth: `${heldWidth}rem` }];
                }

                return [column, toWidthStyle(width)];
            })
        );
    }

    private holdColumnWidths() {
        const rootFontSize = this.getRootFontSize();
        const headers =
            this.scrollContainer?.querySelectorAll<HTMLElement>(
                ':scope > table > thead > tr > th[data-index]'
            ) ?? [];
        this.widthsHeldWhileLoading = {};
        for (const header of headers) {
            const column = this.renderedColumns[Number(header.dataset.index)];
            if (column) {
                this.widthsHeldWhileLoading[getColumnKey(column)] =
                    getUntransformedPixels(header, 'width') / rootFontSize;
            }
        }
    }

    private getCellView(column: Column, row: RowData): CellView {
        const views = getViewsOfColumn(this.cellViews, column);
        let view = views.get(row);
        if (!view) {
            view = createCellView(column, row);
            views.set(row, view);
        }

        if (view.missingComponent) {
            this.renderAgainWhenDefined(view.missingComponent);
        }

        return view;
    }

    private renderAgainWhenDefined(name: string) {
        if (this.awaitedComponents.has(name)) {
            return;
        }

        this.awaitedComponents.add(name);
        const table = new WeakRef(this);
        /* eslint-disable unicorn/prefer-await -- the render that asks for this cannot wait. The table is held weakly, because the promise for a name that is never defined lives as long as the page */
        customElements
            .whenDefined(name)
            .then(() => table.deref()?.forgetCellViews())
            .catch(() =>
                warn(
                    `"${name}" is not a valid name for a custom element, so the cells that ask for it keep showing text.`
                )
            );
        /* eslint-enable unicorn/prefer-await */
    }

    private forgetCellViews() {
        this.cellViews = new WeakMap();
        forceUpdate(this);
    }

    private hasFillerColumn(): boolean {
        return !this.layout || this.layout === 'default';
    }

    private getTranslation(key: string) {
        return translate.get(key, this.language);
    }

    public render() {
        const columns = this.orderedColumns;
        const { rows, offset } = this.getRowsOnPage();
        const data = this.getData();
        const widthStyles = this.getWidthStyles(columns);
        const showEmptyMessage =
            !this.loading && data.length === 0 && this.emptyMessage;
        const totals = hasAggregation(columns, this.aggregates)
            ? this.getTotalCells(columns)
            : [];

        return (
            <Host
                class={{
                    'has-low-density': this.layout === 'lowDensity',
                    'has-pagination-on-top': this.paginationLocation === 'top',
                    'has-aggregation': hasAggregation(columns, this.aggregates),
                    'has-pagination': this.hasSeveralPages(),
                    'has-selection': this.rowSelection?.size > 0,
                }}
            >
                <div
                    ref={(element) => (this.scrollContainer = element)}
                    onScroll={this.handleScroll}
                >
                    <table
                        role="grid"
                        aria-busy={this.loading ? 'true' : undefined}
                        aria-multiselectable={
                            this.rowSelection ? 'true' : undefined
                        }
                        onFocusinCapture={(event) =>
                            this.grid?.handleFocusIn(event)
                        }
                        onFocusout={(event) => this.grid?.handleFocusOut(event)}
                    >
                        <thead>
                            <tr>
                                {this.renderUtilityHeaders()}
                                {columns.map((column, index) =>
                                    this.renderHeader(
                                        column,
                                        index,
                                        widthStyles.get(column)
                                    )
                                )}
                                {this.hasFillerColumn() && (
                                    <td class="filler" role="none" />
                                )}
                            </tr>
                        </thead>
                        <tbody
                            onClick={this.handleBodyClick}
                            onKeyDown={this.handleGridKeyDown}
                            onKeyUp={this.handleGridKeyUp}
                            onMouseDown={
                                this.rowSelection
                                    ? this.handleBodyMouseDown
                                    : undefined
                            }
                            onPointerDown={
                                this.movableRows
                                    ? this.handleBodyPointerDown
                                    : undefined
                            }
                            ref={(element) => (this.bodyElement = element)}
                        >
                            {rows.map((row, index) =>
                                this.renderRow(
                                    row,
                                    offset + index,
                                    columns,
                                    widthStyles
                                )
                            )}
                        </tbody>
                        {this.renderAggregates(totals, widthStyles)}
                    </table>
                </div>
                {this.renderTotals(totals)}
                {this.renderPagination()}
                {this.loading && <limel-spinner size="small" />}
                {showEmptyMessage && <p>{this.emptyMessage}</p>}
            </Host>
        );
    }

    private renderPagination() {
        const pageSize = this.getPageSize();
        if (!pageSize || this.isEmptyWithoutKnownTotal()) {
            return;
        }

        return (
            <limel-pagination
                page={this.getShownPage()}
                pageSize={pageSize}
                totalItems={this.getTotalItems()}
                language={this.language}
                loading={this.loading}
                onGoToPage={this.handleGoToPage}
            />
        );
    }

    private renderUtilityHeaders() {
        const size = this.rowSelection?.size ?? 0;
        const hasUnselectedRow = this.getRows().some(
            (row) => !this.isSelected(row)
        );

        return [
            this.movableRows && <td class="drag" />,
            this.rowSelection && (
                <th class="select" data-column="select">
                    {!this.loading && (
                        <limel-checkbox
                            class="hide-label"
                            onChange={this.handleSelectAll}
                            disabled={this.getData().length === 0}
                            checked={size > 0}
                            indeterminate={size > 0 && hasUnselectedRow}
                            label={this.getTranslation('table.select-all')}
                        />
                    )}
                </th>
            ),
        ];
    }

    private renderHeader(
        column: Column,
        index: number,
        widthStyle: Record<string, string>
    ) {
        const sortable = this.isSortable(column);
        const sorter = this.currentSorting.find(
            (item) => item.column.field === column.field
        );
        const ariaSort = ARIA_SORT[sorter?.direction] ?? 'none';

        return (
            <th
                key={getColumnKey(column)}
                data-column={getColumnKey(column)}
                scope="col"
                data-index={index}
                aria-sort={sortable ? ariaSort : undefined}
                style={widthStyle}
                onPointerDown={
                    this.movableColumns
                        ? (event: PointerEvent) =>
                              this.startColumnDrag(event, column)
                        : undefined
                }
            >
                <div>
                    {sortable ? (
                        <button
                            type="button"
                            onClick={(event) =>
                                this.handleHeaderClick(event, column)
                            }
                        >
                            <i />
                            <span>{column.title}</span>
                        </button>
                    ) : (
                        <span>{column.title}</span>
                    )}
                    {this.renderHeaderComponent(column)}
                </div>
                <hr
                    aria-orientation="vertical"
                    onPointerDown={(event) =>
                        this.startColumnResize(event, column)
                    }
                    onDblClick={() => this.fitColumnToContent(column)}
                />
            </th>
        );
    }

    private renderHeaderComponent(column: Column) {
        if (!column.headerComponent) {
            return;
        }

        let view = this.headerViews.get(column);
        if (!view) {
            view = createHeaderView(column);
            this.headerViews.set(column, view);
        }

        return h(view.name, { ...view.ownProps, ref: view.ref });
    }

    private renderRow(
        row: RowData,
        index: number,
        columns: Column[],
        widthStyles: Map<Column, Record<string, string>>
    ) {
        return (
            <tr
                key={getRowKey(row, index)}
                data-index={index}
                data-reorder-id={this.movableRows ? String(index) : undefined}
                aria-current={this.isActiveRow(row) ? 'true' : undefined}
                aria-selected={
                    this.rowSelection ? String(this.isSelected(row)) : undefined
                }
            >
                {this.movableRows && (
                    <td class="drag" data-drag-handle>
                        <limel-drag-handle
                            dragDirection="vertical"
                            language={this.language}
                        />
                    </td>
                )}
                {this.rowSelection && (
                    <td class="select" data-column="select">
                        <limel-checkbox
                            class="hide-label"
                            checked={this.isSelected(row)}
                            label={this.getTranslation('table.select-row')}
                        />
                    </td>
                )}
                {columns.map((column) =>
                    this.renderCell(column, row, widthStyles.get(column))
                )}
                {this.hasFillerColumn() && <td class="filler" role="none" />}
            </tr>
        );
    }

    private renderCell(
        column: Column,
        row: RowData,
        widthStyle: Record<string, string>
    ) {
        const view = this.getCellView(column, row);
        const style = { ...widthStyle, textAlign: column.horizontalAlign };

        return (
            <td
                key={getColumnKey(column)}
                data-column={getColumnKey(column)}
                style={style}
            >
                {view.component
                    ? h(view.component.name, {
                          ...view.component.ownProps,
                          ref: view.component.ref,
                      })
                    : view.text}
            </td>
        );
    }

    private getAggregate(column: Column): unknown {
        const data = this.getData();
        const isCached =
            this.aggregatedValues?.data === data &&
            this.aggregatedValues.aggregates === this.aggregates;
        if (!isCached) {
            this.aggregatedValues = {
                data: data,
                aggregates: this.aggregates,
                values: new WeakMap(),
            };
        }

        const values = this.aggregatedValues.values;
        if (!values.has(column)) {
            values.set(
                column,
                getAggregatedValue(column, data, this.aggregates)
            );
        }

        return values.get(column);
    }

    private getTotalCells(columns: Column[]): TotalCell[] {
        const cells: TotalCell[] = [];
        if (this.movableRows) {
            cells.push({ key: 'drag', class: 'drag' });
        }

        if (this.rowSelection) {
            cells.push({ key: 'select', class: 'select' });
        }

        for (const column of columns) {
            cells.push({
                key: getColumnKey(column),
                column: column,
                text: toAggregateText(column, this.getAggregate(column)),
            });
        }

        if (this.hasFillerColumn()) {
            cells.push({ key: 'filler', class: 'filler' });
        }

        return cells;
    }

    private renderAggregates(
        totals: TotalCell[],
        widthStyles: Map<Column, Record<string, string>>
    ) {
        if (totals.length === 0) {
            return;
        }

        return (
            <tfoot>
                <tr>
                    {totals.map((cell) => (
                        <td
                            key={cell.key}
                            class={cell.class}
                            style={
                                cell.column && {
                                    ...widthStyles.get(cell.column),
                                    textAlign: cell.column.horizontalAlign,
                                }
                            }
                        >
                            {cell.text}
                        </td>
                    ))}
                </tr>
            </tfoot>
        );
    }

    private renderTotals(totals: TotalCell[]) {
        if (totals.length === 0) {
            return;
        }

        return (
            <footer
                aria-hidden="true"
                ref={(element) => (this.totalsElement = element)}
            >
                {totals.map((cell) => (
                    <span
                        key={cell.key}
                        class={cell.class}
                        style={
                            cell.column && {
                                textAlign: cell.column.horizontalAlign,
                            }
                        }
                    >
                        {cell.text}
                    </span>
                ))}
            </footer>
        );
    }
}
