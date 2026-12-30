// The Tabulator table, kept while the `useNewLimelTable` switch exists.
// Change `limel-table-next` instead. Fix this file only for a bug that hits
// customers on it, then fix both tables and list it in
// https://github.com/Lundalogik/crm-client/issues/1627
import {
    Component,
    h,
    Prop,
    Element,
    Watch,
    EventEmitter,
    Event,
    Host,
    forceUpdate,
} from '@stencil/core';
import {
    TabulatorFull,
    Tabulator,
    Options as TabulatorOptions,
    Sorter as TabulatorSorter,
    SorterFromTable as TabulatorSorterFromTable,
    SortDirection as TabulatorSortDirection,
    ColumnComponent as TabulatorColumnComponent,
    ColumnDefinition as TabulatorColumnDefinition,
    RowComponent as TabulatorRowComponent,
    OptionsData as TabulatorOptionsData,
    OptionsPagination as TabulatorOptionsPagination,
    OptionsColumns as TabulatorOptionsColumns,
} from 'tabulator-tables';
import {
    Column,
    TableParams,
    ColumnSorter,
    ColumnAggregate,
    RowData,
    RowReorderEvent,
    TableScrollPosition,
} from './table.types';
import { ColumnDefinitionFactory, createColumnSorter } from './columns';
import { isEqual, has } from 'lodash-es';
import { ElementPool } from './element-pool';
import { RowDragManager } from './row-drag-manager';
import { TableSelection } from './table-selection';
import { _mapLayout, Layout } from './layout';
import { areRowsEqual } from './utils';
import { Languages } from '../date-picker/date.types';
import translate from '../../global/translations';
import {
    copyClassesFromTable,
    getClassesForTable,
    isNewTableSwitchedOn,
} from './new-table';

const FIRST_PAGE = 1;

/**
 * @exampleComponent limel-example-table-basic
 * @exampleComponent limel-example-table-custom-components
 * @exampleComponent limel-example-table-header-menu
 * @exampleComponent limel-example-table-movable-columns
 * @exampleComponent limel-example-table-movable-rows
 * @exampleComponent limel-example-table-sorting-disabled
 * @exampleComponent limel-example-table-pagination
 * @exampleComponent limel-example-table-local
 * @exampleComponent limel-example-table-remote
 * @exampleComponent limel-example-table-activate-row
 * @exampleComponent limel-example-table-selectable-rows
 * @exampleComponent limel-example-table-default-sorted
 * @exampleComponent limel-example-table-layout-default
 * @exampleComponent limel-example-table-layout-stretch-last-column
 * @exampleComponent limel-example-table-layout-stretch-columns
 * @exampleComponent limel-example-table-layout-low-density
 * @exampleComponent limel-example-table-interactive-rows
 */
@Component({
    tag: 'limel-table',
    styleUrl: 'table.scss',
    shadow: true,
})
export class Table {
    /**
     * Data to be displayed in the table. Provide a stable `id` on each row to keep
     * scroll position, focus, and selections intact across updates.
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
     * Number of rows per page
     */
    @Prop({ reflect: true })
    public pageSize: number;

    /**
     * The number of total rows available for the data
     */
    @Prop({ reflect: true })
    public totalRows: number;

    /**
     * The initial sorted columns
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
     * Column aggregates to be displayed in the table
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
     * Where to scroll to when the first rows are shown, such as the last
     * position you got from `changeScrollPosition` before the user left.
     * Changing it later does nothing, and if the user scrolls before the
     * rows are shown, the table stays where the user put it.
     *
     * Only the table behind the `useNewLimelTable` feature switch uses this.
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
     * Emitted when `mode` is `remote` and the table is loading new data. The
     * consumer is responsible for giving the table new data
     */
    @Event()
    public load: EventEmitter<TableParams>;

    /**
     * Emitted when a row is activated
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
     * Emitted when the table has been scrolled, with the position it is at
     * now. Save it, and give it back as `scrollPosition` to take the user to
     * the same place. It is also emitted when a new page or sorting takes the
     * table to the top, even if it is there already, and then after
     * `changePage` and `load`.
     *
     * Only the table behind the `useNewLimelTable` feature switch emits this.
     */
    @Event()
    public changeScrollPosition: EventEmitter<TableScrollPosition>;

    @Element()
    private host: HTMLLimelTableElement;

    private currentLoad: { page: number; sorters: ColumnSorter[] };

    private tabulator: Tabulator;

    private pool: ElementPool;
    private columnFactory: ColumnDefinitionFactory;
    private initialized = false;
    private pendingColumnRefresh = false;
    private destroyed = false;
    private resizeObserver: ResizeObserver;
    private currentSorting: ColumnSorter[];
    private rowDragManager: RowDragManager;
    private tableSelection: TableSelection;
    private shouldSort = false;
    private hasWarnedOnConflictingMovableAndSortable = false;

    private readonly usesNewTable = isNewTableSwitchedOn();
    private newTable: HTMLElement;
    private classObserver: MutationObserver;
    private readonly classesFromNewTable = new Set<string>();

    constructor() {
        this.handleDataSorting = this.handleDataSorting.bind(this);
        this.handlePageLoaded = this.handlePageLoaded.bind(this);
        this.handleRenderComplete = this.handleRenderComplete.bind(this);
        this.handleAjaxRequesting = this.handleAjaxRequesting.bind(this);
        this.requestData = this.requestData.bind(this);
        this.onClickRow = this.onClickRow.bind(this);
        this.formatRow = this.formatRow.bind(this);
        this.formatRows = this.formatRows.bind(this);
        this.updateMaxPage = this.updateMaxPage.bind(this);
        this.initTabulatorComponent = this.initTabulatorComponent.bind(this);
        this.setSelection = this.setSelection.bind(this);
        this.addColumnAggregator = this.addColumnAggregator.bind(this);
        this.pool = new ElementPool(document);
        this.columnFactory = new ColumnDefinitionFactory(this.pool);
    }

    public connectedCallback() {
        if (!this.usesNewTable) {
            return;
        }

        this.classObserver = new MutationObserver(this.handleClassChange);
        this.classObserver.observe(this.host, { attributeFilter: ['class'] });
        if (this.newTable) {
            this.classObserver.observe(this.newTable, {
                attributeFilter: ['class'],
            });
        }
    }

    public componentWillLoad() {
        if (this.usesNewTable) {
            return;
        }

        this.warnOnConflictingMovableAndSortable();
        this.initRowDragManager();
        this.initTableSelection();
    }

    public componentDidLoad() {
        if (this.usesNewTable) {
            return;
        }

        this.destroyed = false;
        this.init();
    }

    public disconnectedCallback() {
        this.classObserver?.disconnect();
        this.classObserver = null;
        this.destroyed = true;
        this.initialized = false;
        this.pendingColumnRefresh = false;

        this.rowDragManager?.destroy();
        this.rowDragManager = null;

        if (this.resizeObserver) {
            this.resizeObserver.disconnect();
            this.resizeObserver = null;
        }

        if (this.tabulator) {
            this.tabulator.destroy();
            this.tabulator = null;
        }

        this.pool.clear();
    }

    @Watch('totalRows')
    protected totalRowsChanged() {
        this.refreshPageCount();
    }

    @Watch('pageSize')
    protected pageSizeChanged() {
        this.refreshPageCount();
    }

    private refreshPageCount() {
        if (this.usesNewTable) {
            return;
        }

        this.updateMaxPage();
        this.refreshRemotePaginator();
    }

    @Watch('page')
    protected pageChanged() {
        if (
            this.usesNewTable ||
            !this.tabulator ||
            this.tabulator.getPage() === this.page
        ) {
            return;
        }

        this.tabulator.setPage(this.page);
    }

    @Watch('activeRow')
    protected activeRowChanged() {
        if (this.usesNewTable || !this.tabulator) {
            return;
        }

        this.formatRows();
    }

    @Watch('data')
    protected updateData(newData: RowData[] = [], oldData: RowData[] = []) {
        if (this.usesNewTable) {
            return;
        }

        const newIds = this.getRowIds(newData);
        const oldIds = this.getRowIds(oldData);
        const shouldReplace =
            !this.areEqualIds(newIds, oldIds) ||
            !this.isSameOrder(newIds, oldIds);

        setTimeout(async () => {
            if (!this.tabulator || !this.initialized) {
                return;
            }

            if (shouldReplace) {
                this.pool.releaseAll();
                this.tabulator.replaceData(newData);
                this.setSelection();

                return;
            }

            if (!areRowsEqual(newData, oldData)) {
                const patched = this.fillMissingFields(newData, oldData);
                await this.tabulator.updateData(patched);
                if (!this.tabulator) {
                    return;
                }

                this.reformatChangedRows(newData, oldData);
                this.setSelection();

                return;
            }

            if (newData.length > 0) {
                this.tabulator.updateOrAddData(newData);
            }
        }, 0);
    }

    @Watch('columns')
    protected updateColumns(newColumns: Column[], oldColumns: Column[]) {
        if (this.usesNewTable) {
            return;
        }

        if (!this.tabulator || !this.initialized) {
            this.pendingColumnRefresh = true;

            return;
        }

        if (this.areSameColumns(newColumns, oldColumns)) {
            return;
        }

        const columnsInTable = this.tabulator
            .getColumns()
            .filter((c) => c.getField());

        const oldColumnsInTable = columnsInTable.map((c) =>
            oldColumns.find((old) => old.field === c.getField())
        );

        if (this.areSameColumns(newColumns, oldColumnsInTable)) {
            return;
        }

        this.tabulator.setColumns(this.getColumnDefinitions());
        this.shouldSort = true;
    }

    @Watch('aggregates')
    protected updateAggregates(
        newAggregates: ColumnAggregate[],
        oldAggregates: ColumnAggregate[]
    ) {
        if (this.usesNewTable) {
            return;
        }

        if (!this.tabulator || !this.initialized) {
            this.pendingColumnRefresh = true;

            return;
        }

        if (isEqual(newAggregates, oldAggregates)) {
            return;
        }

        if (!this.haveSameAggregateFields(newAggregates, oldAggregates)) {
            this.tabulator.setColumns(this.getColumnDefinitions());
        }

        this.tabulator.recalc();
        this.tabulator.rowManager.redraw();
    }

    @Watch('selection')
    protected updateSelection(newSelection: any[]) {
        if (this.usesNewTable || !this.tableSelection) {
            return;
        }

        this.tableSelection.setSelection(newSelection);
    }

    @Watch('selectable')
    protected updateSelectable() {
        if (this.usesNewTable) {
            return;
        }

        if (this.tableSelection && !this.selectable) {
            this.tableSelection = null;
        }

        this.initTableSelection();
        this.init();
    }

    @Watch('movableRows')
    protected updateMovableRows() {
        if (this.usesNewTable) {
            return;
        }

        this.warnOnConflictingMovableAndSortable();
        this.pool.releaseAll();
        this.rowDragManager?.destroy();
        this.rowDragManager = null;
        this.initRowDragManager();
        this.init();
    }

    @Watch('sortableColumns')
    protected updateSortableColumns() {
        if (this.usesNewTable) {
            return;
        }

        this.warnOnConflictingMovableAndSortable();
        if (!this.tabulator || !this.initialized) {
            this.pendingColumnRefresh = true;

            return;
        }

        this.tabulator.setColumns(this.getColumnDefinitions());
        this.shouldSort = true;
    }

    private warnOnConflictingMovableAndSortable() {
        if (this.hasWarnedOnConflictingMovableAndSortable) {
            return;
        }

        if (!(this.movableRows && this.sortableColumns)) {
            return;
        }

        console.warn(
            'limel-table: combining `movableRows` with `sortableColumns` is not recommended. Sorting reorders the rows visually, so dragging a row to a new position will not match the underlying data order. Set `sortableColumns` to `false` when using `movableRows`.'
        );
        this.hasWarnedOnConflictingMovableAndSortable = true;
    }

    @Watch('sorting')
    protected updateSorting(
        newValue: ColumnSorter[],
        oldValue: ColumnSorter[]
    ) {
        if (this.usesNewTable) {
            return;
        }

        if (!this.tabulator || !this.initialized) {
            this.shouldSort = true;

            return;
        }

        const newSorting = this.getColumnSorter(newValue);
        const oldSorting = this.getColumnSorter(oldValue);
        if (isEqual(newSorting, oldSorting)) {
            return;
        }

        this.tabulator.setSort(newSorting);
    }

    private reformatChangedRows(newData: RowData[], oldData: RowData[]) {
        for (const [i, newRow] of newData.entries()) {
            if (!newRow?.id || isEqual(newRow, oldData[i])) {
                continue;
            }

            const row = this.tabulator.getRow(newRow.id);
            if (row) {
                row.reformat();
            }
        }
    }

    private fillMissingFields(
        newData: RowData[],
        oldData: RowData[]
    ): RowData[] {
        return newData.map((newRow, index) => {
            const oldRow = oldData[index];
            if (!oldRow) {
                return newRow;
            }

            const missingKeys = Object.keys(oldRow).filter(
                // eslint-disable-next-line unicorn/no-computed-property-existence-check -- `in` must also see inherited properties, e.g. getters on class instances
                (key) => !(key in newRow)
            );

            if (missingKeys.length === 0) {
                return newRow;
            }

            const patched = { ...newRow };
            for (const key of missingKeys) {
                patched[key] = undefined;
            }

            return patched;
        });
    }

    private getRowIds(data: RowData[]): Array<string | number> {
        return data.map((item) => item.id ?? item) as Array<string | number>;
    }

    private areEqualIds(
        newIds: Array<string | number>,
        oldIds: Array<string | number>
    ): boolean {
        const newIdSet = new Set(newIds);
        const oldIdSet = new Set(oldIds);

        return (
            newIdSet.size === oldIdSet.size &&
            newIds.every((id) => oldIdSet.has(id))
        );
    }

    private isSameOrder(
        newIds: Array<string | number>,
        oldIds: Array<string | number>
    ): boolean {
        return newIds.every((id, index) => id === oldIds[index]);
    }

    private areSameColumns(newColumns: Column[], oldColumns: Column[]) {
        return (
            newColumns.length === oldColumns.length &&
            newColumns.every((column) => oldColumns.includes(column))
        );
    }

    private haveSameAggregateFields(
        newAggregates: ColumnAggregate[],
        oldAggregates: ColumnAggregate[]
    ) {
        const oldAggregateFields = oldAggregates?.map((a) => a.field) || [];

        return (
            newAggregates?.length === oldAggregates?.length &&
            !!newAggregates?.every((a) => oldAggregateFields.includes(a.field))
        );
    }

    private init() {
        if (this.tabulator) {
            this.pool.releaseAll();
            this.tabulator.destroy();
            this.initialized = false;
        }

        const table: HTMLElement =
            this.host.shadowRoot.querySelector('#tabulator-table');
        this.initTabulatorComponent(table);
    }

    /*
     * Tabulator requires that the html element it's rendered inside
     * has a size before it's created, otherwise it doesn't consider
     * it self renderedy completely. (the callback "renderComplete"
     * is never run).
     *
     * @param table {HTMLElement}
     *
     */
    private initTabulatorComponent(table: HTMLElement) {
        // Some browsers do not implement the ResizeObserver API...
        // If that's the case lets just create the table no
        // matter if its rendered or not.
        if (!('ResizeObserver' in window)) {
            this.tabulator = this.createTabulator(table);
            this.rowDragManager?.observe(table);
            this.setSelection();

            return;
        }

        this.resizeObserver = new ResizeObserver(() => {
            requestAnimationFrame(() => {
                if (this.destroyed) {
                    return;
                }

                this.tabulator = this.createTabulator(table);
                this.rowDragManager?.observe(table);
                this.setSelection();
                this.resizeObserver?.unobserve(table);
                this.resizeObserver?.disconnect();
            });
        });
        this.resizeObserver.observe(table);
    }

    private createTabulator(table: HTMLElement): Tabulator {
        const tabulator = new TabulatorFull(table, this.getOptions());
        tabulator.on('rowClick', this.onClickRow);
        tabulator.on('dataSorting', this.handleDataSorting);
        tabulator.on('pageLoaded', this.handlePageLoaded);
        tabulator.on('columnMoved', this.handleMoveColumn);
        tabulator.on('renderComplete', this.handleRenderComplete);

        if (this.rowDragManager) {
            const armClickGuard = () =>
                this.rowDragManager.armPostDropClickGuard(table);
            tabulator.on('rowMoved', this.rowDragManager.handleRowMoved);
            tabulator.on('rowMoved', armClickGuard);
            tabulator.on('rowMoveCancelled', armClickGuard);
        }

        tabulator.on('tableBuilt', () => {
            if (this.destroyed) {
                tabulator.destroy();

                return;
            }
            this.initialized = true;
            this.applyPendingColumnRefresh();
            if (this.data?.length) {
                this.updateData(this.data, []);

                if (this.isRemoteMode()) {
                    this.updateMaxPage();
                }
            } else if (this.isRemoteMode()) {
                this.tabulator.setData();
            }
        });

        return tabulator;
    }

    private applyPendingColumnRefresh() {
        if (!this.pendingColumnRefresh || !this.tabulator) {
            return;
        }

        this.pendingColumnRefresh = false;
        this.tabulator.setColumns(this.getColumnDefinitions());
        this.tabulator.recalc();
    }

    private initRowDragManager() {
        if (this.movableRows) {
            this.rowDragManager = new RowDragManager(
                this.pool,
                this.reorder,
                () => this.language
            );
        }
    }

    private initTableSelection() {
        if (!this.selectable) {
            return;
        }

        this.tableSelection = new TableSelection(
            () => this.tabulator,
            this.pool,
            this.select,
            (key: string) => this.getTranslation(key)
        );
        this.tableSelection.setSelection(this.selection);
    }

    private setSelection() {
        if (!(this.tabulator && this.tableSelection)) {
            return;
        }

        this.tableSelection.setSelection(this.selection);
    }

    private updateMaxPage() {
        this.tabulator?.setMaxPage(this.calculatePageCount());
    }

    /**
     * In remote mode the visible paginator buttons are rendered from the
     * `last_page` value returned by `ajaxRequestFunc`, not from
     * `setMaxPage`. When `totalRows` or `pageSize` change after init, force
     * Tabulator to re-invoke the ajax callback so the paginator UI picks up
     * the new page count.
     *
     * `replaceData` rather than `setData` because the latter calls
     * `rowManager.resetScroll()` (visible as the table snapping to
     * top-left every refresh). `replaceData` still wipes and rebuilds
     * the row elements as a side-effect of going through the data
     * pipeline (causing a brief flicker), so save and restore the scroll
     * position explicitly: Tabulator's `renderInPosition` path doesn't
     * fully preserve vertical scroll across the row rebuild.
     */
    private async refreshRemotePaginator() {
        if (!this.isRemoteMode() || !this.tabulator || !this.initialized) {
            return;
        }

        const scrollContainer = this.getRowScrollContainer();
        const scrollTop = scrollContainer?.scrollTop ?? 0;
        const scrollLeft = scrollContainer?.scrollLeft ?? 0;

        // `replaceData` resolves through `requestData`, which rejects when the
        // component is destroyed, and Tabulator's ajax pipeline can reject too.
        // Since the watchers call this without awaiting, swallow rejections here
        // to avoid an unhandled promise rejection.
        try {
            await this.tabulator.replaceData();
        } catch {
            return;
        }

        if (!scrollContainer) {
            return;
        }

        scrollContainer.scrollTop = scrollTop;
        scrollContainer.scrollLeft = scrollLeft;
    }

    /**
     * Tabulator's scrollable row container, inside `<limel-table>`'s
     * shadow DOM. The user's vertical/horizontal scroll position within
     * the table lives on this element's `scrollTop` / `scrollLeft`.
     */
    private getRowScrollContainer(): HTMLElement | null {
        return (this.host.shadowRoot?.querySelector('.tabulator-tableholder') ??
            null) as HTMLElement | null;
    }

    private getOptions(): TabulatorOptions {
        const ajaxOptions = this.getAjaxOptions();
        const paginationOptions = this.getPaginationOptions();
        const columnOptions = this.getColumnOptions();
        const rowDragOptions = this.getRowDragOptions();

        return {
            data: this.data,
            layout: _mapLayout(this.layout),
            columns: this.getColumnDefinitions(),
            ...ajaxOptions,
            ...paginationOptions,
            rowFormatter: this.formatRow,
            initialSort: this.getInitialSorting(),
            nestedFieldSeparator: false,
            ...columnOptions,
            ...rowDragOptions,
        };
    }

    private getInitialSorting(): TabulatorSorter[] {
        if (this.currentSorting && this.currentSorting.length > 0) {
            return this.getColumnSorter(this.currentSorting);
        }

        return this.getColumnSorter(this.sorting);
    }

    private getColumnSorter(sorting: ColumnSorter[]): TabulatorSorter[] {
        return sorting.map((sorter: ColumnSorter) => {
            return {
                column: String(sorter.column.field),
                dir: sorter.direction.toLocaleLowerCase() as TabulatorSortDirection,
            };
        });
    }

    private getColumnDefinitions(): TabulatorColumnDefinition[] {
        const columnDefinitions = this.columns
            .map(this.addColumnAggregator)
            .map((column) => {
                const definition = this.columnFactory.create(column);
                const columnSortable = column.headerSort ?? true;
                definition.headerSort = this.sortableColumns && columnSortable;

                return definition;
            });

        if (this.tableSelection) {
            return this.tableSelection.getColumnDefinitions(columnDefinitions);
        }

        return columnDefinitions;
    }

    private addColumnAggregator(column: Column<any>): Column<any> {
        if (!this.aggregates?.length || column.aggregator) {
            return column;
        }

        const aggregate = this.aggregates.find((a) => a.field === column.field);
        if (aggregate) {
            column.aggregator = (col?: Column) => {
                if (!col) {
                    return;
                }

                const value = this.aggregates.find(
                    (a) => a.field === col.field
                )?.value;

                if (col.formatter) {
                    return col.formatter(value);
                }

                return value;
            };
        }

        return column;
    }

    private getAjaxOptions(): TabulatorOptionsData {
        if (!this.isRemoteMode()) {
            return {};
        }

        // Tabulator needs a URL to be set, even though this one will never be
        // used since we have our own custom `ajaxRequestFunc`
        const remoteUrl = 'https://localhost';

        return {
            sortMode: 'remote',
            ajaxURL: remoteUrl,
            ajaxRequestFunc: this.requestData,
            ajaxRequesting: this.handleAjaxRequesting,
        };
    }

    private handleAjaxRequesting() {
        return !this.destroyed;
    }

    private getPaginationOptions(): TabulatorOptionsPagination {
        if (!this.pageSize) {
            return {};
        }

        return {
            pagination: true,
            paginationMode: this.isRemoteMode() ? 'remote' : 'local',
            paginationSize: this.pageSize,
            paginationInitialPage: this.page,
        };
    }

    private requestData(_, __, params: any): Promise<object> {
        if (this.destroyed) {
            return Promise.reject();
        }

        const sorters = params.sorters ?? [];
        const currentPage = params.page ?? FIRST_PAGE;

        if (this.page !== currentPage) {
            this.changePage.emit(currentPage);
        }

        const columnSorters = sorters.map(createColumnSorter(this.columns));

        const load = {
            page: currentPage,
            sorters: columnSorters,
        };

        // In order to make limel-table behave more like a controlled component,
        // we always return the existing data from this function, therefore
        // relying on the consumer component to handle the loading
        // state via the loading prop, if it actually decides to load new data.
        //
        // When pagination is enabled, Tabulator's pagination module unwraps
        // the `{last_page, data}` format. Without pagination, Tabulator
        // expects a plain array directly.
        const resolveExistingData = Promise.resolve(
            this.pageSize
                ? {
                      last_page: this.calculatePageCount(),
                      data: this.data,
                  }
                : this.data
        );

        if (!isEqual(this.currentLoad, load)) {
            this.currentSorting = columnSorters;
            this.currentLoad = load;
            this.load.emit(load);
        }

        return resolveExistingData;
    }

    private isRemoteMode(): boolean {
        return this.mode === 'remote';
    }

    private handleDataSorting(sorters: TabulatorSorterFromTable[]): void {
        const columnSorters = sorters.map(createColumnSorter(this.columns));

        if (this.isRemoteMode()) {
            const tabulatorPage = this.tabulator?.getPage?.();
            const currentPage =
                typeof tabulatorPage === 'number' ? tabulatorPage : this.page;
            const load = {
                page: currentPage ?? FIRST_PAGE,
                sorters: columnSorters,
            };

            if (!isEqual(this.currentLoad, load)) {
                this.currentSorting = columnSorters;
                this.currentLoad = load;
                this.load.emit(load);
            }

            return;
        }

        if (columnSorters.length === 0) {
            return;
        }

        this.sort.emit(columnSorters);
    }

    private handlePageLoaded(page: number): void {
        if (this.isRemoteMode()) {
            return;
        }

        this.changePage.emit(page);
    }

    private handleRenderComplete(): void {
        if (!(this.tabulator && this.shouldSort)) {
            return;
        }

        this.shouldSort = false;
        this.tabulator.setSort(this.getInitialSorting());
    }

    private onClickRow(event: PointerEvent, row: TabulatorRowComponent): void {
        if (row.getPosition === undefined) {
            // Not a data row, probably a CalcComponent
            return;
        }

        if (event.defaultPrevented) {
            return;
        }

        if (this.isActiveRow(row)) {
            this.activeRow = null;
        } else {
            this.activeRow = row.getData();
        }

        this.activate.emit(this.activeRow);
    }

    private readonly getActiveRows: () => TabulatorRowComponent[] = () => {
        if (!this.tabulator) {
            return [];
        }

        return this.tabulator.getRows('active');
    };

    private getActiveRowsData: () => object[] = () => {
        // Note: Tabulator.getData() creates copies of each data object
        // and will break this.selection.has checks, hence why this function
        // intentionally retrieves the data using the row components
        return this.getActiveRows().map((row) => row.getData());
    };

    private selectAllOnChange = (ev: CustomEvent<boolean>) => {
        const selectAll = ev.detail;

        ev.stopPropagation();
        ev.preventDefault();

        const newSelection = selectAll ? this.getActiveRowsData() : [];
        this.select.emit(newSelection);
        this.tableSelection.setSelection(newSelection);
        this.selectAll.emit(selectAll);
    };

    private formatRows() {
        for (const row of this.tabulator.getRows()) {
            this.formatRow(row);
        }
    }

    private formatRow(row: TabulatorRowComponent) {
        if (this.isActiveRow(row)) {
            row.getElement().classList.add('active');
        } else {
            row.getElement().classList.remove('active');
        }

        const interactiveFeedbackElement = row
            .getElement()
            .querySelectorAll('.interactive-feedback');
        if (interactiveFeedbackElement.length > 0) {
            return;
        }

        const element = row.getElement().ownerDocument.createElement('div');
        element.classList.add('interactive-feedback');
        row.getElement().prepend(element);
    }

    private isActiveRow(row: TabulatorRowComponent) {
        if (!this.activeRow) {
            return false;
        }

        const activeRowId = this.activeRow.id ?? null;

        if (activeRowId !== null) {
            return activeRowId === row.getData().id;
        }

        return this.activeRow === row.getData();
    }

    private calculatePageCount(): number {
        let total = this.totalRows;
        if (!total) {
            total = this.data.length;
        }

        return Math.ceil(total / this.pageSize);
    }

    /**
     * Whether any of `columns` shows an aggregation — either because the column
     * carries its own `aggregator`, or because its field has a matching entry in
     * `aggregates`.
     *
     * Deriving from `aggregates` (the source of truth) rather than only from the
     * `aggregator` that `addColumnAggregator` mutates onto the column keeps this
     * correct even when the table is re-fed equivalent columns and aggregates
     * without that mutation being re-applied — e.g. when only the aggregate
     * values change, `updateAggregates` recalculates without re-running
     * `getColumnDefinitions`.
     *
     * @param columns - the column definitions to inspect.
     * @returns whether at least one column shows an aggregation.
     */
    private hasAggregation(columns: Column[]): boolean {
        return columns.some(
            (column) =>
                has(column, 'aggregator') ||
                (this.aggregates ?? []).some(
                    (aggregate) => aggregate.field === column.field
                )
        );
    }

    private readonly getColumnOptions = (): TabulatorOptionsColumns => {
        if (!this.movableColumns) {
            return {};
        }

        return {
            movableColumns: true,
        };
    };

    private readonly getRowDragOptions = (): Partial<TabulatorOptions> => {
        if (!this.rowDragManager) {
            return {};
        }

        return {
            movableRows: true,
            // Tabulator's `rowHeader` inline type narrows `formatter` to a
            // string, but the runtime accepts a function (as `ColumnDefinition`
            // does). Cast bridges the incomplete upstream type.
            rowHeader:
                this.rowDragManager.getRowHeaderDefinition() as TabulatorOptions['rowHeader'],
        };
    };

    private readonly handleMoveColumn = (
        _,
        components: TabulatorColumnComponent[]
    ) => {
        if (!this.movableColumns) {
            return;
        }

        const columns = components.map(this.findColumn).filter(Boolean);
        this.changeColumns.emit(columns);
    };

    private readonly findColumn = (
        component: TabulatorColumnComponent
    ): Column => {
        return this.columns.find((column) => {
            return (
                column.field === component.getField() &&
                column.title === component.getDefinition().title
            );
        });
    };

    render() {
        if (this.usesNewTable) {
            return this.renderNewTable();
        }

        const totalRows = this.totalRows ?? this.data.length;

        return (
            <Host
                class={{
                    'has-low-density': this.layout === 'lowDensity',
                    'has-pagination-on-top': this.paginationLocation === 'top',
                    'has-aggregation': this.hasAggregation(this.columns),
                    'has-pagination': totalRows > this.pageSize,
                    'has-selection': this.tableSelection?.hasSelection,
                }}
            >
                <div id="tabulator-container">
                    {/* Toggle style instead of removing the loader
                    because removing the element will cause a rerender, breaking the
                    tabulator table */}
                    <div
                        id="tabulator-loader"
                        style={{ display: this.loading ? 'flex' : 'none' }}
                    >
                        <limel-spinner size="large" />
                    </div>
                    {this.renderEmptyMessage()}
                    {this.renderSelectAll()}
                    <div id="tabulator-table" />
                </div>
            </Host>
        );
    }

    private renderNewTable() {
        return (
            <Host data-new-table>
                <limel-table-next
                    ref={this.setNewTable}
                    class={getClassesForTable(
                        this.host,
                        this.classesFromNewTable,
                        this
                    )}
                    data={this.data}
                    columns={this.columns}
                    mode={this.mode}
                    layout={this.layout}
                    pageSize={this.pageSize}
                    totalRows={this.totalRows}
                    sorting={this.sorting}
                    activeRow={this.activeRow}
                    movableColumns={this.movableColumns}
                    movableRows={this.movableRows}
                    sortableColumns={this.sortableColumns}
                    loading={this.loading}
                    page={this.page}
                    emptyMessage={this.emptyMessage}
                    aggregates={this.aggregates}
                    selectable={this.selectable}
                    selection={this.selection}
                    language={this.language}
                    paginationLocation={this.paginationLocation}
                    scrollPosition={this.scrollPosition}
                    onActivate={this.handleNewTableActivate}
                />
            </Host>
        );
    }

    private readonly setNewTable = (element: HTMLElement) => {
        if (element === this.newTable) {
            return;
        }

        this.newTable = element;
        if (element) {
            this.classObserver?.observe(element, {
                attributeFilter: ['class'],
            });
        }
    };

    private readonly handleClassChange = () => {
        if (this.newTable) {
            copyClassesFromTable(
                this.newTable,
                this.host,
                this.classesFromNewTable
            );
        }

        forceUpdate(this);
    };

    private readonly handleNewTableActivate = (event: CustomEvent<RowData>) => {
        if (event.composedPath()[0] !== this.newTable) {
            return;
        }

        this.activeRow = event.detail;
    };

    private renderSelectAll() {
        if (!this.selectable) {
            return;
        }

        const showSelectAll = !this.loading && this.tableSelection;

        return (
            <div
                class="select-all"
                style={{ display: showSelectAll ? 'inline-block' : 'none' }}
            >
                <limel-checkbox
                    class="hide-label"
                    onChange={this.selectAllOnChange}
                    disabled={this.data.length === 0}
                    checked={this.tableSelection?.hasSelection}
                    indeterminate={
                        this.tableSelection?.hasSelection &&
                        this.selection?.length < this.data.length
                    }
                    label={this.getTranslation('table.select-all')}
                />
            </div>
        );
    }

    private renderEmptyMessage() {
        const showEmptyMessage =
            !this.loading && this.data.length === 0 && this.emptyMessage;

        return (
            <div
                id="tabulator-empty-text"
                style={{ display: showEmptyMessage ? 'flex' : 'none' }}
            >
                <span>{this.emptyMessage}</span>
            </div>
        );
    }

    private getTranslation = (key: string) => {
        return translate.get(key, this.language);
    };
}
