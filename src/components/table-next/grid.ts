import {
    getRenderedChildren,
    isControl,
    NATIVE_CONTROLS,
} from '../../util/get-focus-target';

const CONTROLS_THAT_USE_ARROW_KEYS =
    'input:not([type="checkbox"]):not([type="button"]):not([type="submit"]):not([type="reset"]), textarea, select, [contenteditable]:not([contenteditable="false"]), [role="combobox"], [role="textbox"], [role="slider"], [role="spinbutton"], [role="listbox"], [role="menu"], [role="menuitem"], [role="tablist"], [role="tab"], [role="radiogroup"], [role="radio"]';

const ROLES_THAT_ONLY_SHOW_SOMETHING =
    '[role="meter"], [role="progressbar"], [role="img"], [role="status"], [role="note"], [role="tooltip"]';

const MODAL_DIALOGS = '[aria-modal="true"], dialog[open]';

const COMPONENTS_THAT_COPY_THEIR_TABINDEX = new Set([
    'limel-icon-button',
    'limel-navigation-button',
]);

// A key of the grid with nowhere to go, which the page must not scroll for
const STAY = 'stay';

// Cells without it, such as the drag handle, are not part of the grid
const GRID_CELL = '[data-column]';

export interface GridOptions {
    getRowId: (index: number) => unknown;
    isActiveRow: (index: number) => boolean;
    activateRow: (index: number) => void;
    toggleRow: (index: number) => void;
    extendRange: (from: number, to: number) => void;
    endRange: () => void;
    getViewportHeight: () => number;
}

interface Position {
    isInHead: boolean;
    rowIndex: number;
    rowId: unknown;
    column: string | null;
    columnIndex: number;
}

interface Place {
    row: HTMLTableRowElement;
    cell: HTMLTableCellElement | null;
}

const getCells = (row: HTMLTableRowElement): HTMLTableCellElement[] =>
    [...row.cells].filter((cell) => cell.matches(GRID_CELL));

const isShadowHostOrComponent = (element: Element): boolean =>
    !!element.shadowRoot || element.localName.includes('-');

const hasOpenPopup = (element: Element): boolean =>
    element.matches('[aria-haspopup][aria-expanded="true"]') ||
    getRenderedChildren(element).some((child) => hasOpenPopup(child));

const getParentOrHost = (element: Element): Element | undefined =>
    element.parentElement ?? (element.getRootNode() as ShadowRoot).host;

const getPathWithin = (element: Element, cell: Element): Set<Element> => {
    const path = new Set<Element>();
    let current = element;
    while (current && current !== cell) {
        path.add(current);
        current = getParentOrHost(current);
    }

    return path;
};

const takesArrowKeys = (control: Element): boolean =>
    control.matches(CONTROLS_THAT_USE_ARROW_KEYS);

const getOnlyControl = (controls: HTMLElement[]): HTMLElement | undefined =>
    controls.length === 1 && !takesArrowKeys(controls[0])
        ? controls[0]
        : undefined;

const setTabIndex = (element: Element, value: string) => {
    if (element.getAttribute('tabindex') !== value) {
        element.setAttribute('tabindex', value);
    }
};

/**
 * Makes a table work as one stop in the tab order, where the arrow keys move
 * between rows and cells.
 *
 * The focus is on a whole row or on a cell. A cell with a single control
 * hands the focus on to that control. Controls inside cells are taken out of
 * the tab order by giving their outermost element `tabindex="-1"`, which
 * also covers everything in its shadow root.
 */
export class Grid {
    private position?: Position;
    private isSpaceUsed = false;
    private isMoving = false;
    private stopCell?: HTMLTableCellElement;
    private readonly removedTabIndexes = new WeakMap<Element, string | null>();
    private readonly observer: MutationObserver;

    constructor(
        public readonly table: HTMLTableElement,
        private readonly options: GridOptions
    ) {
        this.observer = new MutationObserver((records) =>
            this.handleMutations(records)
        );
        this.observe();
        // Listened to here, since nothing in the header can be clicked
        table.tHead?.addEventListener('keydown', (event) =>
            this.handleKeyDown(event)
        );
        table.tHead?.addEventListener('keyup', (event) =>
            this.handleKeyUp(event)
        );
    }

    public observe() {
        this.observer.observe(this.table, { childList: true, subtree: true });
    }

    public disconnect() {
        this.observer.disconnect();
    }

    /**
     * Leaves exactly one row, cell or control of the table in the tab order.
     */
    public sync() {
        const place = this.findPlace();
        const stop = place && this.getFocusTarget(place);

        this.stopCell = place?.cell ?? undefined;
        for (const row of this.getBodyRows()) {
            setTabIndex(row, row === stop ? '0' : '-1');
        }

        const isControl = stop && stop !== place.row && stop !== place.cell;
        const pathToStop = isControl
            ? getPathWithin(stop, place.cell)
            : new Set<Element>();
        for (const row of this.getAllRows()) {
            for (const cell of getCells(row)) {
                this.syncCell(cell, cell === stop, pathToStop);
            }
        }

        this.observeShadowRoots(pathToStop);
    }

    // A component that redraws could take the tab stop away with it, also
    // while the focus is outside the table
    private observeShadowRoots(pathToStop: Set<Element>) {
        const tableRoot = this.table.getRootNode();
        for (const element of pathToStop) {
            const root = element.getRootNode();
            if (root !== tableRoot) {
                this.observer.observe(root, {
                    childList: true,
                    subtree: true,
                });
            }
        }
    }

    // What is drawn late in one cell only concerns that cell, unless it is
    // the one with the tab stop
    private handleMutations(records: MutationRecord[]) {
        const rows = new Set<Node>(this.getAllRows());
        const cells = new Set(
            records.map((record) => this.getCellAround(record.target, rows))
        );
        if (cells.has(undefined) || cells.has(this.stopCell)) {
            this.sync();

            return;
        }

        for (const cell of cells) {
            this.syncCell(cell, false, new Set());
        }
    }

    private getCellAround(
        node: Node,
        rows: Set<Node>
    ): HTMLTableCellElement | undefined {
        let current = node;
        while (current && !rows.has(current.parentNode)) {
            current = current.parentNode;
        }

        const cell = current as HTMLTableCellElement;

        return cell?.matches(GRID_CELL) ? cell : undefined;
    }

    private syncCell(
        cell: HTMLTableCellElement,
        isStop: boolean,
        pathToStop: Set<Element>
    ) {
        for (const child of cell.children) {
            this.removeFromTabOrder(child, pathToStop);
        }

        if (isStop) {
            setTabIndex(cell, '0');
        } else {
            cell.removeAttribute('tabindex');
        }
    }

    public hasFocus(): boolean {
        const root = this.table.getRootNode() as ShadowRoot;

        return !!root.activeElement && this.table.contains(root.activeElement);
    }

    public restoreFocus() {
        const place = this.findPlace();
        if (place) {
            this.getFocusTarget(place).focus({ preventScroll: true });
        }
    }

    public handleFocusIn(event: FocusEvent) {
        const place = !this.isMoving && this.locate(event);
        if (!place) {
            return;
        }

        const origin = event.composedPath()[0] as HTMLElement;
        if (this.isClickBesideControls(origin, place)) {
            place.row.focus({ preventScroll: true });

            return;
        }

        this.position = this.toPosition(place);
        this.sync();
    }

    public handleFocusOut(event: FocusEvent) {
        if (!this.table.contains(event.relatedTarget as Node)) {
            queueMicrotask(() => this.sync());
        }
    }

    public handleKeyDown(event: KeyboardEvent) {
        const place = this.locate(event);
        if (!place || event.defaultPrevented || this.isInDialog(event, place)) {
            return;
        }

        if (event.key === ' ' && !event.repeat) {
            this.isSpaceUsed = false;
        }

        const origin = event.composedPath()[0] as HTMLElement;
        const { row, cell } = place;
        if (origin === row || origin === cell) {
            this.handleGridKey(event, place, false);

            return;
        }

        const controls = cell ? this.getControls(cell) : [];
        if (!controls.includes(origin)) {
            return;
        }

        if (getOnlyControl(controls)) {
            this.handleGridKey(event, place, true);
        } else {
            this.handleKeyInsideCell(event, place, controls, origin);
        }
    }

    public handleKeyUp(event: KeyboardEvent) {
        if (event.key !== ' ' || !this.isSpaceUsed) {
            return;
        }

        this.isSpaceUsed = false;
        event.preventDefault();
    }

    private handleKeyInsideCell(
        event: KeyboardEvent,
        place: Place,
        controls: HTMLElement[],
        origin: HTMLElement
    ) {
        if (event.key === 'Escape' && !hasOpenPopup(place.cell)) {
            event.preventDefault();
            event.stopPropagation();
            this.moveTo(place);
        } else if (event.key === 'Tab') {
            event.preventDefault();
            const step = event.shiftKey ? -1 : 1;
            const index = controls.indexOf(origin) + step + controls.length;
            controls[index % controls.length].focus();
        } else if (
            event.key === ' ' &&
            event.shiftKey &&
            !takesArrowKeys(origin)
        ) {
            event.preventDefault();
            this.toggle(place.row, event);
        }
    }

    private handleGridKey(
        event: KeyboardEvent,
        place: Place,
        isOnControl: boolean
    ) {
        if (event.key === ' ' || event.key === 'Enter') {
            this.handleActionKey(event, place, isOnControl);

            return;
        }

        if (event.altKey) {
            return;
        }

        const isModified = event.ctrlKey || event.metaKey;
        const isJump = event.key === 'Home' || event.key === 'End';
        if (isModified && !isJump) {
            return;
        }

        const target = this.getTarget(event, place);
        if (target === undefined) {
            return;
        }

        event.preventDefault();
        if (target === STAY) {
            return;
        }

        const isSelectingRange =
            event.shiftKey &&
            (event.key === 'ArrowUp' || event.key === 'ArrowDown');
        if (isSelectingRange) {
            this.options.extendRange(
                Number(place.row.dataset.index),
                Number(target.row.dataset.index)
            );
        } else {
            this.options.endRange();
        }

        this.moveTo(target);
    }

    private handleActionKey(
        event: KeyboardEvent,
        place: Place,
        isOnControl: boolean
    ) {
        const isInHead = this.isInHead(place.row);
        if (event.key === ' ' && event.shiftKey) {
            event.preventDefault();
            this.toggle(place.row, event);

            return;
        }

        if (isOnControl) {
            return;
        }

        event.preventDefault();
        const controls = place.cell ? this.getControls(place.cell) : [];
        if (controls.length > 0) {
            if (event.key === 'Enter') {
                controls[0].focus();
            }
        } else if (!isInHead && !event.repeat) {
            this.options.activateRow(Number(place.row.dataset.index));
        }
    }

    private getTarget(
        event: KeyboardEvent,
        { row, cell }: Place
    ): Place | typeof STAY | undefined {
        switch (event.key) {
            case 'ArrowLeft':
            case 'ArrowRight': {
                return this.getTargetSideways(
                    { row: row, cell: cell },
                    event.key === 'ArrowRight' ? 1 : -1
                );
            }
            case 'ArrowUp':
            case 'ArrowDown': {
                const step = event.key === 'ArrowDown' ? 1 : -1;
                if (event.shiftKey && this.isInHead(row)) {
                    return STAY;
                }

                const target = this.getTargetInColumn({ row, cell }, step);

                return event.shiftKey &&
                    target !== STAY &&
                    this.isInHead(target.row)
                    ? STAY
                    : target;
            }
            case 'PageUp':
            case 'PageDown': {
                const step = event.key === 'PageDown' ? 1 : -1;

                return this.getTargetPageAway({ row, cell }, step);
            }
            case 'Home':
            case 'End': {
                const isToEnd = event.key === 'End';

                return this.getTargetAtEnd(
                    { row, cell },
                    isToEnd,
                    event.ctrlKey || event.metaKey
                );
            }
            default: {
                return;
            }
        }
    }

    private getTargetSideways(
        { row, cell }: Place,
        step: number
    ): Place | typeof STAY {
        const cells = getCells(row);
        if (!cell) {
            return step > 0 && cells[0] ? { row, cell: cells[0] } : STAY;
        }

        const next = cells[cells.indexOf(cell) + step];
        if (next) {
            return { row, cell: next };
        }

        return step < 0 && !this.isInHead(row) ? { row, cell: null } : STAY;
    }

    private getTargetInColumn(
        { row, cell }: Place,
        step: number
    ): Place | typeof STAY {
        const rows = this.getAllRows();
        const nextRow = rows[rows.indexOf(row) + step];
        if (!nextRow) {
            return STAY;
        }

        if (!cell) {
            const firstCell = this.isInHead(nextRow)
                ? getCells(nextRow)[0]
                : null;

            return { row: nextRow, cell: firstCell ?? null };
        }

        const index = getCells(row).indexOf(cell);

        return { row: nextRow, cell: getCells(nextRow)[index] ?? null };
    }

    private getTargetPageAway(
        { row, cell }: Place,
        step: number
    ): Place | typeof STAY {
        const rows = this.getBodyRows();
        if (rows.length === 0) {
            return STAY;
        }

        const current = rows.indexOf(row);
        const index = Math.min(
            Math.max(current + step * this.getRowsPerScreen(), 0),
            rows.length - 1
        );
        if (this.isInHead(row) && step < 0) {
            return STAY;
        }

        const column = cell ? getCells(row).indexOf(cell) : -1;

        return {
            row: rows[index],
            cell: getCells(rows[index])[column] ?? null,
        };
    }

    private getTargetAtEnd(
        { row, cell }: Place,
        isToEnd: boolean,
        isWholeTable: boolean
    ): Place | typeof STAY {
        const rows = this.getBodyRows();
        const endRow = isToEnd ? rows.at(-1) : rows[0];
        if (!cell) {
            return endRow ? { row: endRow, cell: null } : STAY;
        }

        const pick = (cells: HTMLTableCellElement[]) =>
            isToEnd ? cells.at(-1) : cells[0];
        const targetRow = isWholeTable ? (endRow ?? row) : row;

        return { row: targetRow, cell: pick(getCells(targetRow)) };
    }

    private getRowsPerScreen(): number {
        const [firstRow] = this.getBodyRows();
        const headHeight = this.table.tHead?.offsetHeight ?? 0;
        const rows = Math.floor(
            (this.options.getViewportHeight() - headHeight) /
                firstRow.offsetHeight
        );

        return Math.max(rows, 1);
    }

    private toggle(row: HTMLTableRowElement, event: KeyboardEvent) {
        this.isSpaceUsed = true;
        if (this.isInHead(row) || event.repeat) {
            return;
        }

        this.options.toggleRow(Number(row.dataset.index));
    }

    private moveTo(place: Place) {
        this.position = this.toPosition(place);
        this.sync();
        // The focus event would only do the same again
        this.isMoving = true;
        this.getFocusTarget(place).focus();
        this.isMoving = false;
    }

    // A dialog that a cell component draws handles its own keys
    private isInDialog(event: Event, { row }: Place): boolean {
        const path = event.composedPath() as Element[];

        return path
            .slice(0, path.indexOf(row))
            .some((element) => element.matches?.(MODAL_DIALOGS));
    }

    private getFocusTarget({ row, cell }: Place): HTMLElement {
        if (!cell) {
            return row;
        }

        return getOnlyControl(this.getControls(cell)) ?? cell;
    }

    private isClickBesideControls(origin: HTMLElement, place: Place): boolean {
        if (this.isInHead(place.row) || origin === place.cell) {
            return false;
        }

        const isComponent =
            this.removedTabIndexes.has(origin) &&
            isShadowHostOrComponent(origin) &&
            !this.isShownControl(origin);

        return isComponent || origin.matches(ROLES_THAT_ONLY_SHOW_SOMETHING);
    }

    private locate(event: Event): Place | undefined {
        const path = event.composedPath() as Element[];
        const rows = new Set<Element>(this.getAllRows());
        for (const [index, element] of path.entries()) {
            if (rows.has(element)) {
                const row = element as HTMLTableRowElement;
                const child = path[index - 1] as HTMLTableCellElement;
                if (!child) {
                    return this.isInHead(row)
                        ? undefined
                        : { row: row, cell: null };
                }

                return child.matches(GRID_CELL)
                    ? { row: row, cell: child }
                    : undefined;
            }
        }
    }

    private findPlace(): Place | undefined {
        const head = this.table.tHead?.rows[0];
        const rows = this.getBodyRows();
        const position = this.position;

        if (!position) {
            const row =
                rows.find((item) =>
                    this.options.isActiveRow(Number(item.dataset.index))
                ) ?? rows[0];
            if (row) {
                return { row: row, cell: null };
            }
        }

        const bodyRow =
            position &&
            !position.isInHead &&
            (rows.find(
                (item) =>
                    this.options.getRowId(Number(item.dataset.index)) ===
                    position.rowId
            ) ??
                rows[Math.min(position.rowIndex, rows.length - 1)]);
        const row = bodyRow || head;
        if (!row) {
            return;
        }

        const cells = getCells(row);
        const isWholeRow =
            bodyRow && (position.column === null || cells.length === 0);
        if (isWholeRow) {
            return { row: row, cell: null };
        }

        const cell =
            cells.find((item) => item.dataset.column === position?.column) ??
            cells[Math.min(position?.columnIndex ?? 0, cells.length - 1)];

        return cell ? { row: row, cell: cell } : undefined;
    }

    private toPosition({ row, cell }: Place): Position {
        const isInHead = this.isInHead(row);

        return {
            isInHead: isInHead,
            rowIndex: this.getBodyRows().indexOf(row),
            rowId: isInHead
                ? undefined
                : this.options.getRowId(Number(row.dataset.index)),
            column: cell ? cell.dataset.column : null,
            columnIndex: cell ? getCells(row).indexOf(cell) : 0,
        };
    }

    private isInHead(row: HTMLTableRowElement): boolean {
        return row.parentElement === this.table.tHead;
    }

    private getBodyRows(): HTMLTableRowElement[] {
        return [...(this.table.tBodies[0]?.rows ?? [])];
    }

    private getAllRows(): HTMLTableRowElement[] {
        return [...(this.table.tHead?.rows ?? []), ...this.getBodyRows()];
    }

    private getControls(element: Element): HTMLElement[] {
        return getRenderedChildren(element).flatMap((child) => {
            if (child.matches(MODAL_DIALOGS)) {
                return [];
            }

            // A host that delegates focus passes it on, and the keys then
            // come from what is inside it
            if (child.shadowRoot?.delegatesFocus) {
                const inner = this.getControls(child);
                if (inner.length > 0) {
                    return inner;
                }
            }

            return this.isShownControl(child)
                ? [child as HTMLElement]
                : this.getControls(child);
        });
    }

    private isShownControl(element: Element): boolean {
        // Notes the copy as taken by the grid, so that it gets removed again
        // when this is the control with the tab stop
        if (this.isCopiedFromHost(element)) {
            this.removedTabIndexes.set(element, null);
        }

        return (
            !element.matches(ROLES_THAT_ONLY_SHOW_SOMETHING) &&
            isControl(element, this.getOwnTabIndex(element)) &&
            element.checkVisibility() &&
            !this.isMadeInvisible(element)
        );
    }

    // The whole table is invisible until Stencil has hydrated it, which does
    // not make its controls hidden ones
    private isMadeInvisible(element: Element): boolean {
        return (
            getComputedStyle(element).visibility === 'hidden' &&
            getComputedStyle(this.table).visibility !== 'hidden'
        );
    }

    private getOwnTabIndex(element: Element): string | null {
        return this.removedTabIndexes.has(element)
            ? this.removedTabIndexes.get(element)
            : element.getAttribute('tabindex');
    }

    // These follow their host only in their next render, so the grid has to
    // undo the copy of its own `-1` itself
    private isCopiedFromHost(element: Element): boolean {
        const root = element.getRootNode() as ShadowRoot;

        return (
            !!root.host &&
            COMPONENTS_THAT_COPY_THEIR_TABINDEX.has(root.host.localName) &&
            this.removedTabIndexes.has(root.host) &&
            this.removedTabIndexes.get(root.host) !== '-1' &&
            element.getAttribute('tabindex') === '-1' &&
            root.host.getAttribute('tabindex') === '-1'
        );
    }

    private removeFromTabOrder(element: Element, pathToStop: Set<Element>) {
        // A negative `tabindex` would take the controls of an open dialog out
        // of the tab order
        if (element.matches(MODAL_DIALOGS)) {
            this.restoreAllWithin(element);

            return;
        }

        const isTabbable =
            isShadowHostOrComponent(element) ||
            element.matches(`${NATIVE_CONTROLS}, [tabindex]`);
        if (pathToStop.has(element)) {
            this.restoreTabIndex(element);
        } else if (isTabbable) {
            const tabIndex = element.getAttribute('tabindex');
            const isSetBySomeoneElse =
                !this.removedTabIndexes.has(element) ||
                (tabIndex !== null && tabIndex !== '-1');
            if (isSetBySomeoneElse) {
                this.removedTabIndexes.set(element, tabIndex);
            }

            setTabIndex(element, '-1');
        }

        for (const child of element.children) {
            this.removeFromTabOrder(child, pathToStop);
        }

        const shadowChildren = element.shadowRoot?.children ?? [];
        for (const child of shadowChildren) {
            if (pathToStop.has(child)) {
                this.removeFromTabOrder(child, pathToStop);
            }
        }
    }

    private restoreAllWithin(element: Element) {
        this.restoreTabIndex(element);
        for (const child of element.children) {
            this.restoreAllWithin(child);
        }
    }

    private restoreTabIndex(element: Element) {
        const holdsFocus = !!element.shadowRoot?.activeElement;
        if (holdsFocus || !this.removedTabIndexes.has(element)) {
            return;
        }

        const tabIndex = this.removedTabIndexes.get(element);
        if (tabIndex === null) {
            element.removeAttribute('tabindex');
        } else {
            setTabIndex(element, tabIndex);
        }

        this.removedTabIndexes.delete(element);
    }
}
