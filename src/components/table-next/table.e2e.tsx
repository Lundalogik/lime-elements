import { render, h } from '@stencil/vitest';
import { cdp, userEvent } from 'vitest/browser';
import { applyProps } from './cells';
import { Column } from '../table/table.types';

describe.each([
    { name: 'limel-table-next', tag: 'limel-table-next', switchedOn: false },
    {
        name: 'limel-table with the new table switched on',
        tag: 'limel-table',
        switchedOn: true,
    },
])('$name', ({ tag, switchedOn }) => {
    const Table = tag;

    const setSwitch = async (value: boolean) => {
        const config = await render(
            <limel-config
                config={{ featureSwitches: { useNewLimelTable: value } }}
            ></limel-config>
        );
        await config.waitForChanges();
    };

    beforeAll(async () => {
        if (switchedOn) {
            await setSwitch(true);
        }
    });

    afterAll(async () => {
        if (switchedOn) {
            await setSwitch(false);
        }
    });

    const getTable = (root: HTMLElement): HTMLElement =>
        root.shadowRoot.querySelector('limel-table-next') ?? root;

    const createColumns = (): Column[] => [
        { field: 'name', title: 'Name' },
        { field: 'age', title: 'Age' },
    ];
    const createData = () => [
        { id: 1, name: 'Cid', age: 30 },
        { id: 2, name: 'Ann', age: 4 },
        { id: 3, name: 'Bob', age: 120 },
        { id: 4, name: 'Dee', age: 30 },
        { id: 5, name: 'Eve', age: 7 },
    ];
    let columns = createColumns();
    let data = createData();

    beforeEach(() => {
        columns = createColumns();
        data = createData();
    });

    let consoleError: ReturnType<typeof vi.spyOn>;

    beforeEach(() => {
        consoleError = vi.spyOn(console, 'error');
    });

    afterEach(() => {
        const errors = consoleError.mock.calls
            .flat()
            .filter((value) => value instanceof Error);
        vi.restoreAllMocks();

        expect(errors, 'errors logged by the table').toEqual([]);
    });

    const nextTask = () => new Promise((resolve) => setTimeout(resolve, 0));
    const nextFrame = () =>
        new Promise((resolve) => requestAnimationFrame(resolve));
    const wait = (milliseconds: number) =>
        new Promise((resolve) => setTimeout(resolve, milliseconds));

    const defineElementThatDraws = (tagName: string, html: string) => {
        if (customElements.get(tagName)) {
            return;
        }

        customElements.define(
            tagName,
            class extends HTMLElement {
                public connectedCallback() {
                    this.innerHTML = html;
                }
            }
        );
    };

    /**
     * Waits until the table has drawn what it was last given.
     * @param waitForChanges
     */
    async function settle(waitForChanges: () => Promise<void>) {
        for (let round = 0; round < 4; round++) {
            await waitForChanges();
            await nextTask();
            await nextFrame();
        }
    }

    async function renderTable(props: Record<string, any>) {
        const result = await render(<Table {...props}></Table>);
        Object.assign(result.root.style, { width: '600px', height: '400px' });
        await result.waitForChanges();
        await vi.waitFor(() => {
            expect(
                getScrollContainer(result.root),
                'the table was not drawn'
            ).not.toBeNull();
        });

        const waitForChanges = () => settle(result.waitForChanges);
        await waitForChanges();

        return { ...result, waitForChanges: waitForChanges };
    }

    /**
     * Renders a table and records what it emits from the very start,
     * which a spy added after rendering would miss.
     * @param props
     */
    async function renderRecordingTable(props: Record<string, any>) {
        const events: string[] = [];
        const describeDetail = (detail: any) => {
            if (detail?.sorters) {
                return `page ${detail.page}, ${describeDetail(detail.sorters)}`;
            }

            if (Array.isArray(detail)) {
                return detail
                    .map((item) =>
                        item?.column
                            ? `${item.column.field} ${item.direction}`
                            : (item?.id ?? item?.title ?? String(item))
                    )
                    .join(', ');
            }

            return String(detail?.id ?? detail);
        };
        const record = (name: string) => (event: CustomEvent) => {
            events.push(`${name}: ${describeDetail(event.detail)}`);
        };

        const result = await renderTable({
            onSort: record('sort'),
            onLoad: record('load'),
            onChangePage: record('changePage'),
            onActivate: record('activate'),
            onSelect: record('select'),
            onSelectAll: record('selectAll'),
            onChangeColumns: record('changeColumns'),
            onReorder: (event: CustomEvent) => {
                const { fromRow, toRow, above } = event.detail;
                events.push(
                    `reorder: ${fromRow.id} ${above ? 'above' : 'below'} ${toRow.id}`
                );
            },
            ...props,
        });

        return { ...result, events: events };
    }

    const textOf = (element: Element) =>
        element.textContent.replaceAll('\u{A0}', ' ').trim();

    const found = <T,>(element: T | null | undefined, description: string) => {
        if (!element) {
            throw new Error(`The table shows no ${description}`);
        }

        return element;
    };

    const getHeaders = (root: HTMLElement) => [
        ...getTable(root).shadowRoot.querySelectorAll<HTMLElement>(
            'th[scope="col"]'
        ),
    ];

    const getHeader = (root: HTMLElement, index: number) =>
        found(getHeaders(root)[index], `header for column ${index}`);

    const getHeaderTitles = (root: HTMLElement) =>
        getHeaders(root).map((header) =>
            textOf(found(header.querySelector('span'), 'title in a header'))
        );

    const getSortArrow = (root: HTMLElement, index: number) =>
        found(
            getHeader(root, index).querySelector('i'),
            `arrow in the header of column ${index}`
        );

    const getSortDirection = (root: HTMLElement, index: number) =>
        getHeader(root, index).getAttribute('aria-sort') ?? 'none';

    const getRows = (root: HTMLElement) => [
        ...getTable(root).shadowRoot.querySelectorAll<HTMLElement>(
            'div > table > tbody > tr'
        ),
    ];

    const getRow = (root: HTMLElement, rowIndex: number) =>
        found(getRows(root)[rowIndex], `row ${rowIndex}`);

    const getCells = (row: HTMLElement) =>
        [
            ...row.querySelectorAll<HTMLElement>(
                ':scope > td:not(.select, .drag)'
            ),
        ].slice(
            0,
            row
                .closest('table')
                .querySelectorAll(':scope > thead > tr > th[scope="col"]')
                .length
        );

    const getCell = (root: HTMLElement, rowIndex: number, columnIndex = 0) =>
        found(
            getCells(getRow(root, rowIndex))[columnIndex],
            `cell ${columnIndex} in row ${rowIndex}`
        );

    const getCellComponent = (
        root: HTMLElement,
        rowIndex: number,
        columnIndex: number,
        name: string
    ) =>
        found(
            getCell(root, rowIndex, columnIndex).querySelector<HTMLElement>(
                name
            ),
            `<${name}> in cell ${columnIndex} of row ${rowIndex}`
        );

    const getCellTexts = (root: HTMLElement) =>
        getRows(root).map((row) => getCells(row).map(textOf));

    const getFirstColumn = (root: HTMLElement) =>
        getCellTexts(root).map((cells) => cells[0]);

    const click = (element: Element, options: MouseEventInit = {}) =>
        element.dispatchEvent(
            new MouseEvent('click', {
                bubbles: true,
                cancelable: true,
                composed: true,
                ...options,
            })
        );

    const clickHeader = (
        root: HTMLElement,
        index: number,
        options: MouseEventInit = {}
    ) => {
        const header = getHeader(root, index);

        return click(header.querySelector('button') ?? header, options);
    };

    const clickCell = (
        root: HTMLElement,
        rowIndex: number,
        columnIndex = 0,
        options: MouseEventInit = {}
    ) => click(getCell(root, rowIndex, columnIndex), options);

    const getRowCheckbox = (root: HTMLElement, rowIndex: number) =>
        found(
            getRow(root, rowIndex).querySelector<HTMLLimelCheckboxElement>(
                ':scope > td.select limel-checkbox'
            ),
            `checkbox in row ${rowIndex}`
        );

    const clickCheckbox = (
        root: HTMLElement,
        rowIndex: number,
        options: MouseEventInit = {}
    ) => click(getRowCheckbox(root, rowIndex), options);

    const getRowCheckboxLabel = (root: HTMLElement, rowIndex: number) =>
        getRowCheckbox(root, rowIndex).label;

    const getCheckboxCell = (root: HTMLElement, rowIndex: number) =>
        found(
            getRow(root, rowIndex).querySelector<HTMLElement>('td.select'),
            `checkbox cell in row ${rowIndex}`
        );

    const getCheckedRows = (root: HTMLElement) =>
        getRows(root).map((_, index) => getRowCheckbox(root, index).checked);

    const getSelectAll = (root: HTMLElement) =>
        found(
            getTable(root).shadowRoot.querySelector<HTMLLimelCheckboxElement>(
                'th.select limel-checkbox'
            ),
            '"select all" checkbox'
        );

    const getSelectAllState = (root: HTMLElement) => {
        const checkbox = getSelectAll(root);

        return {
            checked: checkbox.checked,
            indeterminate: checkbox.indeterminate,
            disabled: checkbox.disabled,
            label: checkbox.label,
        };
    };

    const getSelectAllInput = (root: HTMLElement) =>
        found(
            getSelectAll(root).shadowRoot.querySelector('input'),
            'input of the "select all" checkbox'
        );

    const isSelectAllShownChecked = (root: HTMLElement) =>
        getSelectAllInput(root).checked;

    const clickSelectAll = (root: HTMLElement) =>
        getSelectAllInput(root).click();

    const getActiveRows = (root: HTMLElement) =>
        getRows(root)
            .map((row, index) =>
                row.getAttribute('aria-current') === 'true' ? index : -1
            )
            .filter((index) => index !== -1);

    const getRowBackground = (row: HTMLElement) =>
        getComputedStyle(row).backgroundColor;

    const getPagination = (root: HTMLElement) =>
        getTable(root).shadowRoot.querySelector('limel-pagination');

    const getShownPagination = (root: HTMLElement) =>
        found(getPagination(root), 'pagination');

    const getPageButtons = (root: HTMLElement) => [
        ...getShownPagination(root).shadowRoot.querySelectorAll<HTMLElement>(
            'button[data-page]'
        ),
    ];

    const clickPage = (root: HTMLElement, page: number) =>
        found(
            getPageButtons(root).find(
                (button) => button.dataset.page === String(page)
            ),
            `button for page ${page}`
        ).click();

    const getCurrentPage = (root: HTMLElement) =>
        Number(
            found(
                getPageButtons(root).find(
                    (button) => button.getAttribute('aria-current') === 'page'
                ),
                'current page'
            ).textContent
        );

    const getPageCount = (root: HTMLElement) => getPageButtons(root).length;

    const getTotalsStrip = (root: HTMLElement) =>
        getTable(root).shadowRoot.querySelector<HTMLElement>('footer');

    const getAggregateCells = (root: HTMLElement) => [
        ...(getTotalsStrip(root)?.querySelectorAll<HTMLElement>(
            ':scope > span:not(.select, .drag)'
        ) ?? []),
    ];

    const getAggregates = (root: HTMLElement) =>
        getAggregateCells(root).slice(0, getHeaders(root).length).map(textOf);

    const getAggregatesReadWithTheirColumns = (root: HTMLElement) => {
        const row =
            getTable(root).shadowRoot.querySelector<HTMLElement>(
                'table > tfoot > tr'
            );

        return row ? getCells(row).map(textOf) : [];
    };

    const getScrollContainer = (root: HTMLElement) =>
        getTable(root).shadowRoot.querySelector('table')?.parentElement ?? null;

    const getTableBox = (root: HTMLElement) =>
        found(
            getTable(root).shadowRoot.querySelector<HTMLElement>('table'),
            'table'
        ).getBoundingClientRect();

    const isShown = (element: HTMLElement) =>
        !!element && getComputedStyle(element).display !== 'none';

    const getEmptyMessage = (root: HTMLElement) => {
        const message =
            getTable(root).shadowRoot.querySelector<HTMLElement>('p');

        return isShown(message) ? textOf(message) : null;
    };

    const isLoading = (root: HTMLElement) =>
        isShown(getTable(root).shadowRoot.querySelector('limel-spinner'));

    const getRowHandle = (root: HTMLElement, rowIndex: number) =>
        found(
            getRow(root, rowIndex).querySelector<HTMLLimelDragHandleElement>(
                ':scope > td.drag limel-drag-handle'
            ),
            `drag handle in row ${rowIndex}`
        );

    const getResizeHandle = (root: HTMLElement, index: number) =>
        found(
            getHeader(root, index).querySelector<HTMLElement>(':scope > hr'),
            `resize handle for column ${index}`
        );

    const waitForTransitions = (root: HTMLElement) =>
        Promise.allSettled(
            getTable(root)
                .shadowRoot.getAnimations()
                .map((animation) => animation.finished)
        );

    const centerOf = (element: Element) => {
        const rect = element.getBoundingClientRect();

        return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    };

    /**
     * Sends a real mouse event, which a test page in a scaled frame
     * receives at the given point in its own coordinates.
     * @param type
     * @param point
     * @param point.x
     * @param point.y
     * @param buttons
     */
    const sendMouse = (
        type: 'mouseMoved' | 'mousePressed' | 'mouseReleased',
        point: { x: number; y: number },
        buttons: number
    ) => {
        const frame = (
            globalThis.frameElement as HTMLElement
        )?.getBoundingClientRect() ?? {
            left: 0,
            top: 0,
            width: globalThis.innerWidth,
        };
        const scale = frame.width / globalThis.innerWidth;

        return cdp().send('Input.dispatchMouseEvent', {
            type: type,
            x: frame.left + point.x * scale,
            y: frame.top + point.y * scale,
            button: 'left',
            buttons: buttons,
            clickCount: 1,
        });
    };

    /**
     * Drags with a real mouse: presses on the middle of an element, holds
     * it long enough to count as a drag, moves to a point and lets go.
     * @param from
     * @param to
     * @param to.x
     * @param to.y
     */
    const drag = async (from: Element, to: { x: number; y: number }) => {
        const start = centerOf(from);
        const steps = 8;

        await sendMouse('mouseMoved', start, 0);
        await sendMouse('mousePressed', start, 1);
        let position = start;
        try {
            await wait(300);
            for (let step = 1; step <= steps; step++) {
                const next = {
                    x: start.x + ((to.x - start.x) * step) / steps,
                    y: start.y + ((to.y - start.y) * step) / steps,
                };
                await sendMouse('mouseMoved', next, 1);
                position = next;
            }
        } finally {
            await sendMouse('mouseReleased', position, 0);
        }
    };

    const dragHeader = (root: HTMLElement, from: number, to: number) => {
        const target = getHeader(root, to).getBoundingClientRect();

        return drag(getHeader(root, from), {
            x: target.right - 2,
            y: target.top + target.height / 2,
        });
    };

    const dragRow = (root: HTMLElement, from: number, to: number) =>
        userEvent.dragAndDrop(getRowHandle(root, from), getRow(root, to));

    describe('columns and headers', () => {
        it('shows the title of each column', async () => {
            const { root } = await renderTable({ columns });

            expect(getHeaderTitles(root)).toEqual(['Name', 'Age']);
        });

        it('shows markup in a column title as plain text', async () => {
            const { root } = await renderTable({
                data,
                columns: [{ ...columns[0], title: '<b>Name</b>' }],
            });

            expect(getHeaderTitles(root)).toEqual(['<b>Name</b>']);
            expect(getHeader(root, 0).querySelector('b')).toBeNull();
        });

        it('sorts descending on the first click and ascending on the second', async () => {
            const { root, waitForChanges } = await renderTable({
                data,
                columns,
            });

            clickHeader(root, 1);
            await waitForChanges();

            expect(getFirstColumn(root)).toEqual([
                'Bob',
                'Cid',
                'Dee',
                'Eve',
                'Ann',
            ]);
            expect(getSortDirection(root, 1)).toBe('descending');

            clickHeader(root, 1);
            await waitForChanges();

            expect(getFirstColumn(root)).toEqual([
                'Ann',
                'Eve',
                'Cid',
                'Dee',
                'Bob',
            ]);
            expect(getSortDirection(root, 1)).toBe('ascending');
        });

        it('does not sort a column with `headerSort` turned off', async () => {
            const { root, events, waitForChanges } = await renderRecordingTable(
                {
                    data,
                    columns: [{ ...columns[0], headerSort: false }, columns[1]],
                }
            );

            clickHeader(root, 0);
            await waitForChanges();

            expect(events).toEqual([]);
            expect(getFirstColumn(root)).toEqual([
                'Cid',
                'Ann',
                'Bob',
                'Dee',
                'Eve',
            ]);
            expect(getSortDirection(root, 0)).toBe('none');
        });

        it('does not sort any column when `sortableColumns` is turned off', async () => {
            const { root, events, waitForChanges } = await renderRecordingTable(
                { data, columns, sortableColumns: false }
            );

            clickHeader(root, 0);
            clickHeader(root, 1);
            await waitForChanges();

            expect(events).toEqual([]);
            expect(getFirstColumn(root)[0]).toBe('Cid');
        });

        it('still sorts through the `sorting` prop when `sortableColumns` is turned off', async () => {
            const { root, waitForChanges, setProps } = await renderTable({
                data,
                columns,
                sortableColumns: false,
            });

            setProps({ sorting: [{ column: columns[0], direction: 'ASC' }] });
            await waitForChanges();

            expect(getFirstColumn(root)).toEqual([
                'Ann',
                'Bob',
                'Cid',
                'Dee',
                'Eve',
            ]);
        });

        it('renders a component in the header, next to the title', async () => {
            const propsFactory = vi.fn().mockReturnValue({ size: 'small' });
            const { root } = await renderTable({
                data,
                columns: [
                    {
                        ...columns[0],
                        headerComponent: {
                            name: 'limel-icon',
                            props: { name: 'filter' },
                            propsFactory: propsFactory,
                        },
                    },
                ],
            });

            const icon = found(
                getHeader(root, 0).querySelector('limel-icon'),
                'icon in the header'
            );
            expect(icon.name).toBe('filter');
            expect(icon.size).toBe('small');
            expect(getHeaderTitles(root)).toEqual(['Name']);
            expect(propsFactory).toHaveBeenCalledWith(null);
        });

        it('asks a header component for its properties once per column', async () => {
            const propsFactory = vi.fn().mockReturnValue({});
            const { root, waitForChanges, setProps } = await renderTable({
                data,
                columns: [
                    {
                        ...columns[0],
                        headerComponent: {
                            name: 'span',
                            propsFactory: propsFactory,
                        },
                    },
                    columns[1],
                ],
            });

            clickHeader(root, 1);
            await waitForChanges();
            setProps({ data: [...data].reverse(), loading: true });
            await waitForChanges();

            expect(propsFactory).toHaveBeenCalledTimes(1);
        });

        it('follows a new order of the same column objects in the `columns` prop', async () => {
            const { root, setProps, waitForChanges } = await renderTable({
                data,
                columns,
            });

            setProps({ columns: [columns[1], columns[0]] });
            await waitForChanges();

            expect(getHeaderTitles(root)).toEqual(['Age', 'Name']);
        });

        it('follows a new order of new column objects in the `columns` prop', async () => {
            const { root, setProps, waitForChanges } = await renderTable({
                data,
                columns,
            });

            setProps({ columns: [{ ...columns[1] }, { ...columns[0] }] });
            await waitForChanges();

            expect(getHeaderTitles(root)).toEqual(['Age', 'Name']);
            expect(getFirstColumn(root)[0]).toBe('30');
        });

        it('moves the component in a cell with its column when the columns come in a new order', async () => {
            const withInputs = columns.map((column) => ({
                ...column,
                component: { name: 'input' },
            }));
            const { root, setProps, waitForChanges } = await renderTable({
                data,
                columns: withInputs,
            });
            const nameInput = getCellComponent(root, 0, 0, 'input');

            setProps({ columns: [withInputs[1], withInputs[0]] });
            await waitForChanges();

            expect(getCellComponent(root, 0, 1, 'input')).toBe(nameInput);
            expect((nameInput as HTMLInputElement).value).toBe('Cid');
        });

        it('adds and removes columns given in the `columns` prop', async () => {
            const { root, setProps, waitForChanges } = await renderTable({
                data,
                columns,
            });

            setProps({ columns: [columns[1]] });
            await waitForChanges();
            expect(getHeaderTitles(root)).toEqual(['Age']);

            setProps({ columns: [...columns, { field: 'id', title: 'Id' }] });
            await waitForChanges();
            expect(getHeaderTitles(root)).toEqual(['Name', 'Age', 'Id']);
            expect(getCellTexts(root)[0]).toEqual(['Cid', '30', '1']);
        });

        it('hints at sorting by moving the arrow while the pointer is on a header', async () => {
            const { root, waitForChanges } = await renderTable({
                data,
                columns,
            });
            const header = getHeader(root, 1);
            const getAnimation = () =>
                getComputedStyle(getSortArrow(root, 1)).animationName;

            await userEvent.hover(header);
            expect(getAnimation()).toBe('limel-table-hint-at-sorting');

            clickHeader(root, 1);
            await waitForChanges();
            expect(getAnimation()).toBe('limel-table-nudge-sorting-arrow');

            await userEvent.unhover(header);
            expect(getAnimation()).toBe('none');
        });

        it('shows an arrow in the header of the sorted column', async () => {
            const { root, waitForChanges } = await renderTable({
                data,
                columns,
            });
            const getArrow = () => getComputedStyle(getSortArrow(root, 1));
            const transparent = 'rgba(0, 0, 0, 0)';

            clickHeader(root, 1);
            await waitForChanges();
            await waitForTransitions(root);

            expect(getArrow().opacity).toBe('1');
            expect(getArrow().borderBottomColor).not.toBe(transparent);
            expect(getArrow().borderTopWidth).toBe('0px');

            clickHeader(root, 1);
            await waitForChanges();
            await waitForTransitions(root);

            expect(getArrow().opacity).toBe('1');
            expect(getArrow().borderTopColor).not.toBe(transparent);
            expect(getArrow().borderBottomWidth).toBe('0px');
        });
    });

    describe('cells', () => {
        it('shows the value of each field', async () => {
            const { root } = await renderTable({ data, columns });

            expect(getCellTexts(root)).toEqual([
                ['Cid', '30'],
                ['Ann', '4'],
                ['Bob', '120'],
                ['Dee', '30'],
                ['Eve', '7'],
            ]);
        });

        it('shows what the formatter returns, given the value and the row', async () => {
            const formatter = vi.fn(
                (value: number, row: any) => `${row.name} is ${value}`
            );
            const { root } = await renderTable({
                data,
                columns: [{ ...columns[1], formatter: formatter }],
            });

            expect(getFirstColumn(root)[0]).toBe('Cid is 30');
            expect(formatter).toHaveBeenCalledWith(30, data[0]);
        });

        it('shows markup in a value as plain text', async () => {
            const { root } = await renderTable({
                data: [{ id: 1, name: '<b>bold</b>' }],
                columns,
            });

            expect(getFirstColumn(root)).toEqual(['<b>bold</b>']);
            expect(getCell(root, 0).querySelector('b')).toBeNull();
        });

        it('shows markup that a formatter returns as plain text', async () => {
            const { root } = await renderTable({
                data,
                columns: [
                    {
                        ...columns[0],
                        formatter: (value: string) => `<i>${value}</i>`,
                    },
                ],
            });

            expect(getFirstColumn(root)[0]).toBe('<i>Cid</i>');
            expect(getCell(root, 0).querySelector('i')).toBeNull();
        });

        it('shows an empty cell for a missing value', async () => {
            const { root } = await renderTable({
                data: [{ id: 1, name: 'Cid' }],
                columns,
            });

            expect(getCellTexts(root)).toEqual([['Cid', '']]);
        });

        it('shows a list in a cell as its items', async () => {
            const { root } = await renderTable({
                data: [{ id: 1, name: ['sales', 'vip'] }],
                columns,
            });

            expect(getFirstColumn(root)).toEqual(['sales,vip']);
        });

        it('shows an empty cell, and warns, for an object in a cell', async () => {
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
            const { root } = await renderTable({
                data: [{ id: 1, name: { first: 'Cid' } }],
                columns,
            });

            expect(getFirstColumn(root)).toEqual(['']);
            expect(warn).toHaveBeenCalledTimes(1);
            expect(warn.mock.calls[0][0]).toContain('"name"');
            expect(warn.mock.calls[0][0]).not.toContain('Cid');
        });

        it('renders a component in a cell with the field, the value, the row and its props', async () => {
            const onPing = vi.fn();
            const { root } = await renderTable({
                data,
                columns: [
                    {
                        ...columns[0],
                        component: {
                            name: 'span',
                            props: { title: 'configured', onPing: onPing },
                            propsFactory: (row: any) => ({
                                lang: `row-${row.id}`,
                            }),
                        },
                    },
                ],
            });

            const element: any = getCellComponent(root, 1, 0, 'span');
            expect(element.field).toBe('name');
            expect(element.value).toBe('Ann');
            expect(element.data).toBe(data[1]);
            expect(element.title).toBe('configured');
            expect(element.lang).toBe('row-2');

            element.dispatchEvent(new CustomEvent('ping'));
            expect(onPing).toHaveBeenCalledTimes(1);
        });

        it('gives a component in a cell the properties it declares before the component is connected', async () => {
            const tagName = `test-cell-that-reads-props-when-connected-${switchedOn ? 'on' : 'off'}`;
            const seenWhenConnected: unknown[] = [];
            customElements.define(
                tagName,
                class extends HTMLElement {
                    private currentValue: unknown;

                    public get value() {
                        return this.currentValue;
                    }

                    public set value(value: unknown) {
                        this.currentValue = value;
                    }

                    public connectedCallback() {
                        seenWhenConnected.push(this.value);
                    }
                }
            );

            await renderTable({
                data: data.slice(0, 2),
                columns: [
                    {
                        field: 'name',
                        title: 'Name',
                        component: { name: tagName },
                    },
                ],
            });

            expect(seenWhenConnected).toEqual(['Cid', 'Ann']);
        });

        it('gives a component in a cell a native property it declares again before it is connected', async () => {
            const tagName = `test-cell-that-reads-its-title-when-connected-${switchedOn ? 'on' : 'off'}`;
            const seenWhenConnected: unknown[] = [];
            customElements.define(
                tagName,
                class extends HTMLElement {
                    private currentTitle: unknown;

                    public get title() {
                        return this.currentTitle as string;
                    }

                    public set title(title: string) {
                        this.currentTitle = title;
                    }

                    public connectedCallback() {
                        seenWhenConnected.push(this.title);
                    }
                }
            );

            await renderTable({
                data: data.slice(0, 1),
                columns: [
                    {
                        field: 'name',
                        title: 'Name',
                        component: {
                            name: tagName,
                            props: { title: 'configured' },
                        },
                    },
                ],
            });

            expect(seenWhenConnected).toEqual(['configured']);
        });

        it('shows the value as text when the component of a column is no element the browser knows', async () => {
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
            const { root } = await renderTable({
                data,
                columns: [{ ...columns[0], component: { name: 'badge' } }],
            });

            expect(getFirstColumn(root)[0]).toBe('Cid');
            expect(getTable(root).shadowRoot.querySelector('badge')).toBeNull();
            expect(warn).toHaveBeenCalledWith(expect.stringContaining('badge'));
        });

        it('lets a component in a cell emit an event its column listens for while it is connected', async () => {
            const tagName = 'test-cell-that-is-ready-when-connected';
            if (!customElements.get(tagName)) {
                customElements.define(
                    tagName,
                    class extends HTMLElement {
                        public connectedCallback() {
                            this.dispatchEvent(new CustomEvent('ready'));
                        }
                    }
                );
            }

            const onReady = vi.fn();
            const { root } = await renderTable({
                data: data.slice(0, 2),
                columns: [
                    {
                        field: 'name',
                        title: 'Name',
                        component: { name: tagName, props: { onReady } },
                    },
                ],
            });

            expect(onReady).toHaveBeenCalledTimes(2);

            getCellComponent(root, 0, 0, tagName).dispatchEvent(
                new CustomEvent('ready')
            );

            expect(onReady).toHaveBeenCalledTimes(3);
        });

        it('listens for an event whose name ends in `Capture` by that exact name', async () => {
            const tagName = 'test-cell-for-capture-names';
            if (!customElements.get(tagName)) {
                customElements.define(tagName, class extends HTMLElement {});
            }

            const onReadyCapture = vi.fn();
            const { root } = await renderTable({
                data: data.slice(0, 1),
                columns: [
                    {
                        field: 'name',
                        title: 'Name',
                        component: { name: tagName, props: { onReadyCapture } },
                    },
                ],
            });
            const element = getCellComponent(root, 0, 0, tagName);

            element.dispatchEvent(new CustomEvent('ready'));
            expect(onReadyCapture).not.toHaveBeenCalled();

            element.dispatchEvent(new CustomEvent('readyCapture'));
            expect(onReadyCapture).toHaveBeenCalledTimes(1);
        });

        it('leaves a native property at its own default when a cell stops giving it', async () => {
            const row = { id: 1, name: 'Ann', locked: true };
            const { root, waitForChanges, setProps } = await renderTable({
                data: [row],
                columns: [
                    {
                        ...columns[0],
                        component: {
                            name: 'img',
                            propsFactory: (item: typeof row) =>
                                item.locked ? { draggable: false } : {},
                        },
                    },
                ],
            });
            const image = getRow(root, 0).querySelector('img');
            expect(image.draggable).toBe(false);

            row.locked = false;
            setProps({ data: [row] });
            await waitForChanges();

            expect(getRow(root, 0).querySelector('img')).toBe(image);
            expect(image.draggable).toBe(true);
            expect(image.hasAttribute('draggable')).toBe(false);
        });

        it('gives a component in a cell the formatted value', async () => {
            const { root } = await renderTable({
                data,
                columns: [
                    {
                        ...columns[1],
                        formatter: (value: number) => `${value} years`,
                        component: { name: 'span' },
                    },
                ],
            });

            const element: any = getCellComponent(root, 0, 0, 'span');
            expect(element.value).toBe('30 years');
        });

        it('shows the value as text when the component of a column is not registered', async () => {
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
            const name = `limel-test-missing-${Date.now()}`;
            const { root } = await renderTable({
                data,
                columns: [{ ...columns[0], component: { name: name } }],
            });

            expect(getFirstColumn(root)[0]).toBe('Cid');
            expect(getTable(root).shadowRoot.querySelector(name)).toBeNull();
            expect(warn).toHaveBeenCalledWith(expect.stringContaining(name));
        });

        it('aligns the cells of a column', async () => {
            const { root } = await renderTable({
                data,
                columns: [
                    columns[0],
                    { ...columns[1], horizontalAlign: 'right' },
                ],
            });

            expect(getComputedStyle(getCell(root, 0, 1)).textAlign).toBe(
                'right'
            );
        });

        it('renders a component that is registered after the table was drawn', async () => {
            vi.spyOn(console, 'warn').mockImplementation(() => {});
            const name = `limel-test-late-cell-${Date.now()}`;
            const { root, waitForChanges } = await renderTable({
                data,
                columns: [{ ...columns[0], component: { name: name } }],
            });

            expect(getFirstColumn(root)[0]).toBe('Cid');
            expect(getCell(root, 0).querySelector(name)).toBeNull();

            customElements.define(name, class extends HTMLElement {});
            await customElements.whenDefined(name);
            await waitForChanges();

            const cell: any = getCellComponent(root, 0, 0, name);
            expect(cell.value).toBe('Cid');
        });

        it('warns when the name of a component can never be registered', async () => {
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
            const { root, waitForChanges } = await renderTable({
                data,
                columns: [{ ...columns[0], component: { name: 'Not-Valid' } }],
            });
            await waitForChanges();

            expect(getFirstColumn(root)[0]).toBe('Cid');
            expect(
                warn.mock.calls.some(([message]) =>
                    String(message).includes('not a valid name')
                )
            ).toBe(true);
        });

        it('does not style a component in a cell as its own spinner or empty message', async () => {
            const { root } = await renderTable({
                data,
                columns: [
                    { ...columns[0], component: { name: 'p' } },
                    { ...columns[1], component: { name: 'limel-spinner' } },
                ],
            });

            expect(
                getComputedStyle(getCellComponent(root, 0, 0, 'p')).position
            ).toBe('static');
            expect(
                getComputedStyle(getCellComponent(root, 0, 1, 'limel-spinner'))
                    .position
            ).not.toBe('absolute');
        });

        it('takes away a property that a cell component no longer gets when its row changes', async () => {
            const { root, waitForChanges, setProps } = await renderTable({
                data: [{ id: 1, name: 'Cid', age: 30 }],
                columns: [
                    {
                        ...columns[0],
                        component: {
                            name: 'input',
                            propsFactory: (row) =>
                                row.age > 10 ? { placeholder: 'Adult' } : {},
                        },
                    },
                ],
            });
            const getInput = () =>
                getRow(root, 0).querySelector('input') as HTMLInputElement;
            const input = getInput();
            expect(input.placeholder).toBe('Adult');

            setProps({ data: [{ id: 1, name: 'Cid', age: 4 }] });
            await waitForChanges();

            expect(getInput()).toBe(input);
            expect(input.placeholder).toBe('');
        });

        it('unchecks a native checkbox when applyProps no longer gives it `checked`', () => {
            const input = document.createElement('input');
            input.type = 'checkbox';
            input.setAttribute('checked', '');
            applyProps(input, { checked: true });

            applyProps(input, {});

            expect(input.checked).toBe(false);
            expect(input.hasAttribute('checked')).toBe(false);
        });

        it('clears the value and attribute of a native input when applyProps gets no props', () => {
            const input = document.createElement('input');
            input.setAttribute('value', 'seed');
            applyProps(input, { value: 'first' });

            applyProps(input, {});

            expect(input.value).toBe('');
            expect(input.hasAttribute('value')).toBe(false);
        });
    });

    describe('digits', () => {
        const getDigitSetting = (element: Element) =>
            getComputedStyle(element).fontVariantNumeric;

        const getTextWidth = (element: Element) => {
            const range = document.createRange();
            range.selectNodeContents(element);

            return range.getBoundingClientRect().width;
        };

        it('asks the font for digits of equal width in the header, the cells and the aggregates', async () => {
            const { root } = await renderTable({
                data,
                columns,
                aggregates: [{ field: 'age', value: 191 }],
            });
            const totalInTheTable = found(
                getTable(root).shadowRoot.querySelector<HTMLElement>(
                    'table > tfoot > tr > td:nth-of-type(2)'
                ),
                'aggregate in the table'
            );

            expect(textOf(totalInTheTable)).toBe('191');
            expect(getDigitSetting(getHeader(root, 1))).toBe('tabular-nums');
            expect(getDigitSetting(getCell(root, 0, 1))).toBe('tabular-nums');
            expect(getDigitSetting(totalInTheTable)).toBe('tabular-nums');
            expect(getDigitSetting(getAggregateCells(root)[1])).toBe(
                'tabular-nums'
            );
        });

        it('asks for digits of equal width inside a component in a cell too', async () => {
            const { root } = await renderTable({
                data,
                columns: [
                    columns[0],
                    {
                        ...columns[1],
                        component: {
                            name: 'limel-chip',
                            propsFactory: (row: { age: number }) => ({
                                text: String(row.age),
                            }),
                        },
                    },
                ],
            });
            const chip = getCellComponent(root, 0, 1, 'limel-chip');

            await vi.waitFor(() => {
                expect(chip.shadowRoot?.querySelector('.text')).not.toBeNull();
            });

            expect(
                getDigitSetting(chip.shadowRoot.querySelector('.text'))
            ).toBe('tabular-nums');
        });

        it('draws the digits in a cell as wide as the font draws digits of equal width', async () => {
            const { root, waitForChanges } = await renderTable({
                data: [
                    { id: 1, name: 'Cid', age: 1111 },
                    { id: 2, name: 'Ann', age: 8888 },
                ],
                columns,
            });
            root.style.fontFamily = 'system-ui';
            await waitForChanges();

            const getWidthWithEqualDigits = (text: string) => {
                const probe = document.createElement('span');
                probe.textContent = text;
                const cellStyle = getComputedStyle(getCell(root, 0, 1));
                probe.style.fontFamily = cellStyle.fontFamily;
                probe.style.fontSize = cellStyle.fontSize;
                probe.style.fontWeight = cellStyle.fontWeight;
                probe.style.fontVariantNumeric = 'tabular-nums';
                document.body.append(probe);
                const width = getTextWidth(probe);
                probe.remove();

                return width;
            };

            expect(getWidthWithEqualDigits('1111')).toBeGreaterThan(0);
            expect(getTextWidth(getCell(root, 0, 1))).toBe(
                getWidthWithEqualDigits('1111')
            );
            expect(getTextWidth(getCell(root, 1, 1))).toBe(
                getWidthWithEqualDigits('8888')
            );
        });
    });

    describe('data updates', () => {
        it('shows the same rows given in a new array, and emits nothing', async () => {
            const { root, events, waitForChanges, setProps } =
                await renderRecordingTable({ data, columns });
            const rowBefore = getRow(root, 2);

            setProps({ data: [...data] });
            await waitForChanges();

            expect(getFirstColumn(root)).toEqual([
                'Cid',
                'Ann',
                'Bob',
                'Dee',
                'Eve',
            ]);
            expect(getRow(root, 2)).toBe(rowBefore);
            expect(events).toEqual([]);
        });

        it('keeps the element of a row whose id looks like the place of a row without one', async () => {
            const rowWithId = { id: 'row-at-1', name: 'Ann', age: 4 };
            const { root, waitForChanges, setProps } = await renderTable({
                data: [rowWithId, { name: 'Bob', age: 120 }],
                columns,
            });
            const element = getRow(root, 0);

            setProps({ data: [{ id: 'c', name: 'Cid', age: 30 }, rowWithId] });
            await waitForChanges();

            expect(getRow(root, 1)).toBe(element);
        });

        it('shows a row that was replaced by a changed copy, in the same row element', async () => {
            const { root, waitForChanges, setProps } = await renderTable({
                data,
                columns,
            });
            const rowBefore = getRow(root, 2);

            setProps({
                data: data.map((row) =>
                    row.id === 3 ? { ...row, name: 'Robert' } : row
                ),
            });
            await waitForChanges();

            expect(getRow(root, 2)).toBe(rowBefore);
            expect(getFirstColumn(root)[2]).toBe('Robert');
        });

        it('keeps the row element of a row with an id, when a row without an id had its place as key', async () => {
            const withId = { id: 1, name: 'Ada', age: 36 };
            const { root, waitForChanges, setProps } = await renderTable({
                data: [withId, { name: 'Bo', age: 41 }],
                columns,
            });
            const rowBefore = getRow(root, 0);

            setProps({ data: [{ id: 2, name: 'Cy', age: 29 }, withId] });
            await waitForChanges();

            expect(getFirstColumn(root)).toEqual(['Cy', 'Ada']);
            expect(getRow(root, 1)).toBe(rowBefore);
        });

        it('shows a field that was removed from a changed copy as empty', async () => {
            const { root, waitForChanges, setProps } = await renderTable({
                data,
                columns,
            });

            setProps({
                data: data.map((row) =>
                    row.id === 3 ? { id: 3, name: 'Bob' } : row
                ),
            });
            await waitForChanges();

            expect(getCellTexts(root)[2]).toEqual(['Bob', '']);
        });

        it('shows a value that was changed on the row object itself', async () => {
            const rows = data.map((row) => ({ ...row }));
            const { root, waitForChanges, setProps } = await renderTable({
                data: rows,
                columns: [
                    columns[0],
                    { ...columns[1], component: { name: 'span' } },
                ],
            });

            rows[1].name = 'Changed';
            rows[1].age = 99;
            setProps({ data: [...rows] });
            await waitForChanges();

            expect(getFirstColumn(root)[1]).toBe('Changed');
            expect((getCellComponent(root, 1, 1, 'span') as any).value).toBe(
                99
            );
        });

        it('shows a change on the row object itself that a formatter or a component reads from another field', async () => {
            const rows = data.map((row) => ({ ...row }));
            const { root, waitForChanges, setProps } = await renderTable({
                data: rows,
                columns: [
                    {
                        ...columns[0],
                        formatter: (value: string, row: any) =>
                            `${value} (${row.age})`,
                    },
                    {
                        ...columns[0],
                        component: {
                            name: 'span',
                            propsFactory: (row: any) => ({ title: row.age }),
                        },
                    },
                ],
            });

            rows[1].age = 99;
            setProps({ data: [...rows] });
            await waitForChanges();

            expect(getFirstColumn(root)[1]).toBe(`${rows[1].name} (99)`);
            expect(getCellComponent(root, 1, 1, 'span').title).toBe('99');
        });

        it('redraws every cell of a row that is replaced by a changed copy', async () => {
            const { root, waitForChanges, setProps } = await renderTable({
                data,
                columns: [
                    {
                        ...columns[0],
                        formatter: (value: string, row: any) =>
                            `${value} (${row.age})`,
                    },
                    columns[1],
                ],
            });

            setProps({
                data: data.map((row) =>
                    row.id === 2 ? { ...row, age: 99 } : row
                ),
            });
            await waitForChanges();

            expect(getCellTexts(root)[1]).toEqual(['Ann (99)', '99']);
        });

        it('leaves the row object it was given first as it is, when the row is replaced by a changed copy', async () => {
            const { waitForChanges, setProps } = await renderTable({
                data,
                columns,
            });
            const firstRow = data[2];

            setProps({
                data: data.map((row) =>
                    row.id === 3 ? { id: 3, name: 'Robert' } : row
                ),
            });
            await waitForChanges();

            expect(firstRow).toEqual({ id: 3, name: 'Bob', age: 120 });
        });

        it('shows rows that were added and leaves out rows that were removed', async () => {
            const { root, events, waitForChanges, setProps } =
                await renderRecordingTable({ data, columns });

            setProps({
                data: [
                    ...data.filter((row) => row.id !== 2),
                    { id: 6, name: 'Fay', age: 51 },
                ],
            });
            await waitForChanges();

            expect(getFirstColumn(root)).toEqual([
                'Cid',
                'Bob',
                'Dee',
                'Eve',
                'Fay',
            ]);
            expect(events).toEqual([]);
        });

        it('shows rows in the order they are given', async () => {
            const { root, events, waitForChanges, setProps } =
                await renderRecordingTable({ data, columns });

            setProps({ data: [...data].reverse() });
            await waitForChanges();

            expect(getFirstColumn(root)).toEqual([
                'Eve',
                'Dee',
                'Bob',
                'Ann',
                'Cid',
            ]);
            expect(events).toEqual([]);
        });

        it('shows rows that are given later in the order of the sorting', async () => {
            const { root, waitForChanges, setProps } = await renderTable({
                data,
                columns,
            });
            clickHeader(root, 0);
            await waitForChanges();

            setProps({ data: [...data, { id: 6, name: 'Abe', age: 51 }] });
            await waitForChanges();

            expect(getFirstColumn(root)).toEqual([
                'Eve',
                'Dee',
                'Cid',
                'Bob',
                'Ann',
                'Abe',
            ]);
        });

        it('shows a change made to a row while it was not in the table', async () => {
            const rows = data.map((row) => ({ ...row }));
            const { root, waitForChanges, setProps } = await renderTable({
                data: rows,
                columns,
            });

            setProps({ data: rows.slice(1) });
            await waitForChanges();
            rows[0].name = 'Changed';
            setProps({ data: [...rows] });
            await waitForChanges();

            expect(getFirstColumn(root)[0]).toBe('Changed');
        });

        it('keeps the scroll position when a row changes', async () => {
            const manyRows = Array.from({ length: 60 }, (_, index) => ({
                id: index + 1,
                name: `Row ${index + 1}`,
            }));
            const { root, waitForChanges, setProps } = await renderTable({
                data: manyRows,
                columns,
            });
            const scrollContainer = getScrollContainer(root);
            scrollContainer.scrollTop = 500;
            await waitForChanges();

            setProps({
                data: manyRows.map((row) =>
                    row.id === 40 ? { ...row, name: 'Changed' } : row
                ),
            });
            await waitForChanges();

            expect(scrollContainer.scrollTop).toBe(500);
        });

        it('scrolls a row clear of the header when it is brought into view from above', async () => {
            const manyRows = Array.from({ length: 60 }, (_, index) => ({
                id: index + 1,
                name: `Row ${index + 1}`,
            }));
            const { root, waitForChanges } = await renderTable({
                data: manyRows,
                columns,
            });
            getScrollContainer(root).scrollTop = 500;
            await waitForChanges();

            getRow(root, 3).scrollIntoView({ block: 'nearest' });
            await waitForChanges();

            expect(
                getRow(root, 3).getBoundingClientRect().top
            ).toBeGreaterThanOrEqual(
                getHeader(root, 0).getBoundingClientRect().bottom - 1
            );
        });

        it('scrolls a header clear of the checkboxes when it is brought into view from the right', async () => {
            const { root, waitForChanges } = await renderTable({
                data: [
                    {
                        id: 1,
                        name: 'Short',
                        age: 'An age that is much too long to fit '.repeat(5),
                    },
                ],
                columns,
                selectable: true,
            });
            const scrollContainer = getScrollContainer(root);
            scrollContainer.scrollLeft = scrollContainer.scrollWidth;
            await waitForChanges();
            expect(scrollContainer.scrollLeft).toBeGreaterThan(0);

            getHeader(root, 0).scrollIntoView({ inline: 'nearest' });
            await waitForChanges();

            expect(
                getHeader(root, 0).getBoundingClientRect().left
            ).toBeGreaterThanOrEqual(
                found(
                    getTable(root).shadowRoot.querySelector('thead .select'),
                    'header above the checkboxes'
                ).getBoundingClientRect().right - 1
            );
        });

        it('keeps the page, the selection and the active row when a row changes', async () => {
            const { root, events, waitForChanges, setProps } =
                await renderRecordingTable({
                    data,
                    columns,
                    pageSize: 2,
                    page: 2,
                    selectable: true,
                    selection: [data[3]],
                    activeRow: data[2],
                });
            events.length = 0;

            setProps({
                data: data.map((row) =>
                    row.id === 3 ? { ...row, name: 'Robert' } : row
                ),
            });
            await waitForChanges();

            expect(getFirstColumn(root)).toEqual(['Robert', 'Dee']);
            expect(getCurrentPage(root)).toBe(2);
            expect(getCheckedRows(root)).toEqual([false, true]);
            expect(getActiveRows(root)).toEqual([0]);
            expect(events).toEqual([]);
        });

        it('keeps the selection and the active row when rows are added and removed', async () => {
            const { root, events, waitForChanges, setProps } =
                await renderRecordingTable({
                    data,
                    columns,
                    selectable: true,
                    selection: [data[3]],
                    activeRow: data[2],
                });
            events.length = 0;

            setProps({ data: data.filter((row) => row.id !== 1) });
            await waitForChanges();

            expect(getCheckedRows(root)).toEqual([false, false, true, false]);
            expect(getActiveRows(root)).toEqual([1]);
            expect(events).toEqual([]);
        });

        it('does not ask a cell for its properties again when nothing changed', async () => {
            const propsFactory = vi.fn().mockReturnValue({});
            const { waitForChanges, setProps } = await renderTable({
                data,
                columns: [
                    {
                        ...columns[0],
                        component: { name: 'span', propsFactory: propsFactory },
                    },
                ],
            });
            const callsAfterFirstRender = propsFactory.mock.calls.length;

            setProps({ data: data.map((row) => ({ ...row })), loading: true });
            await waitForChanges();

            expect(propsFactory.mock.calls).toHaveLength(callsAfterFirstRender);
        });

        it('draws the rows and columns it gets after having none', async () => {
            const { root, waitForChanges, setProps } = await renderTable({
                data: null,
                columns: null,
            });

            setProps({ data: data, columns: columns });
            await waitForChanges();

            expect(getHeaderTitles(root)).toEqual(['Name', 'Age']);
            expect(getRows(root)).toHaveLength(5);

            setProps({ data: null });
            await waitForChanges();

            expect(getRows(root)).toHaveLength(0);
        });
    });

    describe('hover effects while the table scrolls', () => {
        const renderScrollingTable = async (props = {}) => {
            const result = await renderRecordingTable({
                columns: Array.from({ length: 12 }, (_, index) => ({
                    field: `field${index}`,
                    title: `Column number ${index}`,
                })),
                data: Array.from({ length: 60 }, (_, index) => ({
                    id: index + 1,
                    field0: `Row ${index}`,
                })),
                class: 'has-interactive-rows',
                ...props,
            });
            const scroller = getScrollContainer(result.root);
            const box = scroller.getBoundingClientRect();
            const middle = {
                x: box.left + box.width / 2,
                y: box.top + box.height / 2,
            };

            return { ...result, scroller: scroller, middle: middle };
        };

        const showStylesAtOnce = (root: HTMLElement) => {
            const style = document.createElement('style');
            style.textContent = '* { transition: none !important; }';
            getTable(root).shadowRoot.append(style);

            const colors = {
                '--contrast-100': '100, 100, 100',
                '--contrast-200': '120, 120, 120',
                '--contrast-400': '140, 140, 140',
                '--contrast-500': '160, 160, 160',
                '--table-row-background-color--active': 'rgb(0, 0, 255)',
                '--table-row-background-color--hover': 'rgb(255, 0, 0)',
            };
            for (const [name, value] of Object.entries(colors)) {
                root.style.setProperty(name, value);
            }
        };

        const getRaisedRows = (root: HTMLElement) =>
            getRows(root).filter((row) => getComputedStyle(row).zIndex === '1');

        const scrollAndSample = async <T,>(
            scroller: HTMLElement,
            step: ScrollToOptions,
            sample: () => T
        ) => {
            const samples: T[] = [];
            for (let frame = 0; frame < 20; frame++) {
                scroller.scrollBy(step);
                await nextFrame();
                await nextFrame();
                samples.push(sample());
            }

            return samples;
        };

        it('leaves the hover look off the rows that pass under the pointer, and gives it back after the scroll', async () => {
            const { root, scroller, middle } = await renderScrollingTable();
            await sendMouse('mouseMoved', middle, 0);
            await vi.waitFor(() => expect(getRaisedRows(root)).toHaveLength(1));
            const rowBeforeScroll = getRaisedRows(root)[0];

            const raisedPerFrame = await scrollAndSample(
                scroller,
                { top: 15 },
                () => getRaisedRows(root).length
            );

            expect(scroller.scrollTop).toBe(300);
            expect(raisedPerFrame).toEqual(raisedPerFrame.map(() => 0));
            await vi.waitFor(() => expect(getRaisedRows(root)).toHaveLength(1));
            expect(getRaisedRows(root)[0]).not.toBe(rowBeforeScroll);
        });

        it('keeps the hover look of the row that stays under the pointer in a sideways scroll', async () => {
            const { root, scroller, middle } = await renderScrollingTable();
            await sendMouse('mouseMoved', middle, 0);
            await vi.waitFor(() => expect(getRaisedRows(root)).toHaveLength(1));
            const row = getRaisedRows(root)[0];

            const keptPerFrame = await scrollAndSample(
                scroller,
                { left: 10 },
                () => getRaisedRows(root).includes(row)
            );

            expect(scroller.scrollLeft).toBe(200);
            expect(keptPerFrame).toEqual(keptPerFrame.map(() => true));
        });

        it('leaves the hover look off the headers that pass under the pointer, and gives it back after the scroll', async () => {
            const { root, scroller, middle } = await renderScrollingTable();
            const overHeaders = {
                x: middle.x,
                y: centerOf(getHeader(root, 0)).y,
            };
            const getAnimatedArrows = () =>
                getHeaders(root).filter(
                    (header) =>
                        getComputedStyle(header.querySelector('i'))
                            .animationName !== 'none'
                );
            await sendMouse('mouseMoved', overHeaders, 0);
            await vi.waitFor(() => expect(getAnimatedArrows()).toHaveLength(1));

            const animatedPerFrame = await scrollAndSample(
                scroller,
                { left: 10 },
                () => getAnimatedArrows().length
            );

            expect(scroller.scrollLeft).toBe(200);
            expect(animatedPerFrame).toEqual(animatedPerFrame.map(() => 0));
            await vi.waitFor(() => expect(getAnimatedArrows()).toHaveLength(1));
        });

        it('leaves the checkbox and the tint of the active row as they are when they pass under the pointer', async () => {
            const { root, scroller, middle } = await renderScrollingTable({
                selectable: true,
                activeRow: { id: 10 },
            });
            showStylesAtOnce(root);
            const getLook = () =>
                [
                    getComputedStyle(getRow(root, 9)).backgroundColor,
                    ...getRows(root).map(
                        (_, index) =>
                            getComputedStyle(getRowCheckbox(root, index))
                                .opacity
                    ),
                ].join(' ');
            await sendMouse('mouseMoved', { x: 0, y: 0 }, 0);
            const lookWithoutPointer = getLook();
            await sendMouse('mouseMoved', middle, 0);
            await vi.waitFor(() =>
                expect(getLook()).not.toBe(lookWithoutPointer)
            );

            const looks = await scrollAndSample(scroller, { top: 15 }, getLook);

            expect(looks).toEqual(looks.map(() => lookWithoutPointer));
        });

        it('leaves the background and the arrow of the headers that pass under the pointer as they are', async () => {
            const { root, scroller, middle } = await renderScrollingTable();
            clickHeader(root, 3);
            await vi.waitFor(() =>
                expect(getSortDirection(root, 3)).toBe('descending')
            );
            showStylesAtOnce(root);
            const getLook = () =>
                getHeaders(root)
                    .map((header) => {
                        const arrow = getComputedStyle(
                            header.querySelector('i')
                        );

                        return [
                            getComputedStyle(header).backgroundColor,
                            arrow.opacity,
                            arrow.animationName,
                        ].join(' ');
                    })
                    .join(', ');
            await sendMouse('mouseMoved', middle, 0);
            const lookWithoutPointer = getLook();
            await sendMouse(
                'mouseMoved',
                { x: middle.x, y: centerOf(getHeader(root, 0)).y },
                0
            );
            await vi.waitFor(() =>
                expect(getLook()).not.toBe(lookWithoutPointer)
            );

            const looks = await scrollAndSample(
                scroller,
                { left: 10 },
                getLook
            );

            expect(looks).toEqual(looks.map(() => lookWithoutPointer));
        });

        it('still activates the row that is clicked right after a scroll', async () => {
            const { root, scroller, middle, events } =
                await renderScrollingTable();
            await sendMouse('mouseMoved', middle, 0);
            await scrollAndSample(scroller, { top: 15 }, () => null);

            scroller.scrollBy({ top: 15 });
            await nextFrame();
            const raisedWhenPressed = getRaisedRows(root).length;
            const pressedRow = getTable(root)
                .shadowRoot.elementFromPoint(middle.x, middle.y)
                .closest('tr');
            const pressedId = getRows(root).indexOf(pressedRow) + 1;
            await sendMouse('mousePressed', middle, 1);
            await sendMouse('mouseReleased', middle, 0);

            expect(raisedWhenPressed).toBe(0);
            expect(pressedId).toBeGreaterThan(1);
            await vi.waitFor(() =>
                expect(
                    events.filter((event) => event.startsWith('activate'))
                ).toEqual([`activate: ${pressedId}`])
            );
        });

        it('keeps the focus outline of a row while the table scrolls', async () => {
            const { root, scroller } = await renderScrollingTable();
            root.style.setProperty('--lime-primary-color', 'rgb(0, 0, 255)');
            getRow(root, 0).focus();
            await userEvent.keyboard('{ArrowDown}');
            const focusedRow = getRow(root, 1);

            const outlinePerFrame = await scrollAndSample(
                scroller,
                { top: 5 },
                () => getComputedStyle(focusedRow).outlineStyle
            );

            expect(getTable(root).shadowRoot.activeElement).toBe(focusedRow);
            expect(outlinePerFrame).toEqual(outlinePerFrame.map(() => 'solid'));
        });
    });

    describe('sorting given as nothing', () => {
        it('draws the rows as given when it is created with `sorting`, `selection` and `aggregates` as `null`', async () => {
            const { root } = await renderTable({
                data,
                columns,
                selectable: true,
                sorting: null,
                selection: null,
                aggregates: null,
            });

            expect(getFirstColumn(root)).toEqual([
                'Cid',
                'Ann',
                'Bob',
                'Dee',
                'Eve',
            ]);
            expect(getCheckedRows(root)).not.toContain(true);
            expect(getTotalsStrip(root)).toBeNull();
            expect(getAggregatesReadWithTheirColumns(root)).toEqual([]);
        });

        it('goes back to the given order when `sorting` is set to `null`, and sorts again after that', async () => {
            const { root, waitForChanges, setProps } = await renderTable({
                data,
                columns,
                sorting: [{ column: columns[0], direction: 'DESC' }],
            });
            const unsorted = data.map((row) => row.name);
            expect(getFirstColumn(root)).not.toEqual(unsorted);

            setProps({ sorting: null });
            await waitForChanges();
            expect(getFirstColumn(root)).toEqual(unsorted);

            setProps({ sorting: [{ column: columns[0], direction: 'ASC' }] });
            await waitForChanges();
            expect(getFirstColumn(root)).toEqual(
                [...unsorted].sort((a, b) => a.localeCompare(b))
            );
        });
    });

    describe('sorting in local mode', () => {
        const sortBy = async (
            values: unknown[],
            clicks: number
        ): Promise<string[]> => {
            const { root, waitForChanges } = await renderTable({
                data: values.map((value, index) => ({
                    id: index + 1,
                    value: value,
                })),
                columns: [
                    { field: 'id', title: 'Id' },
                    { field: 'value', title: 'Value' },
                ],
            });
            for (let count = 0; count < clicks; count++) {
                clickHeader(root, 1);
                await waitForChanges();
            }

            return getFirstColumn(root);
        };

        it('sorts numbers by their value', async () => {
            const numbers = [10, 2, -1, 33, 2.5];

            expect(await sortBy(numbers, 1)).toEqual(['4', '1', '5', '2', '3']);
            expect(await sortBy(numbers, 2)).toEqual(['3', '2', '5', '1', '4']);
        });

        it('sorts text alphabetically, ignoring case', async () => {
            const words = ['banana', 'Apple', 'cherry', 'apricot', 'Blueberry'];

            expect(await sortBy(words, 2)).toEqual(['2', '4', '1', '5', '3']);
        });

        it('sorts text with digits in it by the value of the digits', async () => {
            const rooms = ['Room 10', 'Room 2', 'Room 1'];

            expect(await sortBy(rooms, 2)).toEqual(['3', '2', '1']);
        });

        it('sorts numbers given as text by their value', async () => {
            const numbers = ['10', '9', '100'];

            expect(await sortBy(numbers, 2)).toEqual(['2', '1', '3']);
        });

        it('sorts booleans', async () => {
            const booleans = [true, false, true, false];

            expect(await sortBy(booleans, 2)).toEqual(['2', '4', '1', '3']);
        });

        it('sorts dates written as ISO text by their time', async () => {
            const dates = ['2024-03-01', '2023-12-24', '2024-01-15'];

            expect(await sortBy(dates, 2)).toEqual(['2', '3', '1']);
        });

        it('sorts dates by their time', async () => {
            const { root, waitForChanges } = await renderTable({
                data: [
                    new Date('2024-03-01'),
                    new Date('2023-12-24'),
                    new Date('2024-01-15'),
                ].map((date, index) => ({ id: index + 1, value: date })),
                columns: [
                    { field: 'id', title: 'Id' },
                    { field: 'value', title: 'Value' },
                ],
            });

            clickHeader(root, 1);
            await waitForChanges();

            expect(getSortDirection(root, 1)).toBe('descending');
            expect(getFirstColumn(root)).toEqual(['1', '3', '2']);

            clickHeader(root, 1);
            await waitForChanges();

            expect(getSortDirection(root, 1)).toBe('ascending');
            expect(getFirstColumn(root)).toEqual(['2', '3', '1']);
        });

        it('puts empty values first in ascending order and last in descending order', async () => {
            const values = [5, null, 1, undefined, 3];

            expect(await sortBy(values, 2)).toEqual(['2', '4', '3', '5', '1']);
            expect(await sortBy(values, 1)).toEqual(['1', '5', '3', '2', '4']);
        });

        it('emits `sort` once when it is created with a sorting', async () => {
            const { root, events } = await renderRecordingTable({
                data,
                columns,
                sorting: [{ column: columns[0], direction: 'ASC' }],
            });

            expect(events).toEqual(['sort: name ASC']);
            expect(getFirstColumn(root)[0]).toBe('Ann');
            expect(getSortDirection(root, 0)).toBe('ascending');
        });

        it('sorts numbers by their value, also after a click, when it is created with a sorting on their column', async () => {
            const { root, waitForChanges } = await renderTable({
                data,
                columns,
                sorting: [{ column: columns[1], direction: 'ASC' }],
            });

            expect(getFirstColumn(root)).toEqual([
                'Ann',
                'Eve',
                'Cid',
                'Dee',
                'Bob',
            ]);

            clickHeader(root, 1);
            await waitForChanges();

            expect(getFirstColumn(root)).toEqual([
                'Bob',
                'Cid',
                'Dee',
                'Eve',
                'Ann',
            ]);
        });

        it('emits nothing when it is created without a sorting', async () => {
            const { events } = await renderRecordingTable({
                data,
                columns,
                pageSize: 2,
            });

            expect(events).toEqual([]);
        });

        it('emits `sort` with the column and the direction for each click on a header', async () => {
            const sort = vi.fn();
            const { root, waitForChanges } = await renderTable({
                data,
                columns,
                onSort: sort,
            });

            clickHeader(root, 0);
            clickHeader(root, 0);
            clickHeader(root, 1);
            await waitForChanges();

            expect(sort.mock.calls.map(([event]) => event.detail)).toEqual([
                [{ column: columns[0], direction: 'DESC' }],
                [{ column: columns[0], direction: 'ASC' }],
                [{ column: columns[1], direction: 'DESC' }],
            ]);
        });

        it('adds a column to the sorting on a shift-click', async () => {
            const { root, events, waitForChanges } = await renderRecordingTable(
                { data, columns }
            );

            clickHeader(root, 1);
            clickHeader(root, 0, { shiftKey: true });
            await waitForChanges();

            expect(events.at(-1)).toBe('sort: age DESC, name DESC');
            expect(getFirstColumn(root)).toEqual([
                'Eve',
                'Dee',
                'Cid',
                'Bob',
                'Ann',
            ]);
        });

        it('sorts when the `sorting` prop changes', async () => {
            const { root, events, waitForChanges, setProps } =
                await renderRecordingTable({ data, columns });

            setProps({ sorting: [{ column: columns[0], direction: 'DESC' }] });
            await waitForChanges();

            expect(events).toEqual(['sort: name DESC']);
            expect(getFirstColumn(root)[0]).toBe('Eve');
            expect(getSortDirection(root, 0)).toBe('descending');
        });

        it('sorts by the last column in the `sorting` prop first, and by the ones before it when values are equal', async () => {
            const { root, waitForChanges, setProps } = await renderTable({
                data,
                columns,
            });

            setProps({
                sorting: [
                    { column: columns[0], direction: 'DESC' },
                    { column: columns[1], direction: 'ASC' },
                ],
            });
            await waitForChanges();

            expect(getFirstColumn(root)).toEqual([
                'Ann',
                'Eve',
                'Dee',
                'Cid',
                'Bob',
            ]);
        });

        it('emits nothing and keeps the order when the sorted column is removed', async () => {
            const { root, events, waitForChanges, setProps } =
                await renderRecordingTable({ data, columns });
            clickHeader(root, 0);
            await waitForChanges();
            events.length = 0;

            setProps({ columns: [columns[1]] });
            await waitForChanges();

            expect(events).toEqual([]);
            expect(getFirstColumn(root)).toEqual(['7', '30', '30', '120', '4']);
        });

        it('shows a value that was changed in place when an equal new row object is given', async () => {
            const row = { id: 1, name: 'Cid', age: 30 };
            const { root, waitForChanges, setProps } = await renderTable({
                data: [row],
                columns,
            });
            expect(getFirstColumn(root)).toEqual(['Cid']);

            row.name = 'Cyd';
            setProps({ data: [{ ...row }] });
            await waitForChanges();

            expect(getFirstColumn(root)).toEqual(['Cyd']);
        });

        it('shows a list that was changed in place when an equal new row object is given', async () => {
            const tags = ['sales'];
            const row = { id: 1, name: 'Ann', tags: tags };
            const { root, waitForChanges, setProps } = await renderTable({
                data: [row],
                columns: [{ field: 'tags', title: 'Tags' }],
            });

            tags.push('vip');
            setProps({ data: [{ ...row }] });
            await waitForChanges();

            expect(getFirstColumn(root)).toEqual(['sales,vip']);
        });

        it('leaves a cell component as it is when an equal copy replaces its row', async () => {
            const tagName = 'test-cell-that-counts-its-data';
            if (!customElements.get(tagName)) {
                customElements.define(
                    tagName,
                    class extends HTMLElement {
                        public static readonly dataGiven: unknown[] = [];
                        private currentData: unknown;

                        public get data() {
                            return this.currentData;
                        }

                        public set data(data: unknown) {
                            this.currentData = data;
                            (this.constructor as any).dataGiven.push(data);
                        }
                    }
                );
            }

            const dataGiven: unknown[] = (customElements.get(tagName) as any)
                .dataGiven;
            const { root, waitForChanges, setProps } = await renderTable({
                data,
                columns: [{ ...columns[0], component: { name: tagName } }],
            });
            dataGiven.length = 0;

            setProps({ data: data.map((row) => ({ ...row })) });
            await waitForChanges();

            expect(dataGiven).toEqual([]);
            expect((getRow(root, 0).querySelector(tagName) as any).data).toBe(
                data[0]
            );
        });

        it('shows a list that was changed in place when its row is given again', async () => {
            const tags = ['sales'];
            const row = { id: 1, name: 'Ann', tags: tags };
            const { root, waitForChanges, setProps } = await renderTable({
                data: [row],
                columns: [{ field: 'tags', title: 'Tags' }],
            });
            expect(getFirstColumn(root)).toEqual(['sales']);

            tags.push('vip');
            setProps({ data: [row] });
            await waitForChanges();

            expect(getFirstColumn(root)).toEqual(['sales,vip']);
        });

        it('keeps the sorting a user chose when an equal `sorting` is given again', async () => {
            const { root, events, waitForChanges, setProps } =
                await renderRecordingTable({ data, columns, sorting: [] });
            const given = getFirstColumn(root);
            clickHeader(root, 0);
            await waitForChanges();
            const sorted = getFirstColumn(root);
            expect(sorted).not.toEqual(given);
            events.length = 0;

            setProps({ sorting: [] });
            await waitForChanges();

            expect(events).toEqual([]);
            expect(getFirstColumn(root)).toEqual(sorted);
        });

        it('goes back to the order the rows were given, without an event, when `sorting` is emptied', async () => {
            const { root, events, waitForChanges, setProps } =
                await renderRecordingTable({
                    data,
                    columns,
                    sorting: [{ column: columns[0], direction: 'ASC' }],
                });
            events.length = 0;

            setProps({ sorting: [] });
            await waitForChanges();

            expect(events).toEqual([]);
            expect(getFirstColumn(root)[0]).toBe('Cid');
        });
    });

    describe('pages in local mode', () => {
        it('splits the rows into pages', async () => {
            const { root, events, waitForChanges } = await renderRecordingTable(
                { data, columns, pageSize: 2 }
            );

            expect(getFirstColumn(root)).toEqual(['Cid', 'Ann']);
            expect(getPageCount(root)).toBe(3);

            clickPage(root, 3);
            await waitForChanges();

            expect(getFirstColumn(root)).toEqual(['Eve']);
            expect(getCurrentPage(root)).toBe(3);
            expect(events).toEqual(['changePage: 3']);
        });

        it('shows the page it is created with, and emits nothing', async () => {
            const { root, events } = await renderRecordingTable({
                data,
                columns,
                pageSize: 2,
                page: 2,
            });

            expect(getFirstColumn(root)).toEqual(['Bob', 'Dee']);
            expect(getCurrentPage(root)).toBe(2);
            expect(events).toEqual([]);
        });

        it('emits nothing when the `page` prop follows a page picked in the pagination', async () => {
            const { root, events, waitForChanges, setProps } =
                await renderRecordingTable({ data, columns, pageSize: 2 });
            clickPage(root, 2);
            await waitForChanges();
            events.length = 0;

            setProps({ page: 2 });
            await waitForChanges();

            expect(events).toEqual([]);
            expect(getCurrentPage(root)).toBe(2);
        });

        it('follows the `page` prop', async () => {
            const { root, events, waitForChanges, setProps } =
                await renderRecordingTable({ data, columns, pageSize: 2 });

            setProps({ page: 2 });
            await waitForChanges();

            expect(getFirstColumn(root)).toEqual(['Bob', 'Dee']);
            expect(events).toEqual(['changePage: 2']);
        });

        it('shows the first page when `page` is set to nothing', async () => {
            const { root, events, waitForChanges, setProps } =
                await renderRecordingTable({
                    data,
                    columns,
                    pageSize: 2,
                    page: 2,
                });

            setProps({ page: undefined });
            await waitForChanges();

            expect(getRows(root)).toHaveLength(2);
            expect(getCurrentPage(root)).toBe(1);
            expect(events).toEqual(['changePage: 1']);
        });

        it('shows the last page, and says so, when the `page` prop does not exist', async () => {
            const { root, events, waitForChanges, setProps } =
                await renderRecordingTable({ data, columns, pageSize: 2 });

            setProps({ page: 9 });
            await waitForChanges();

            expect(events).toEqual(['changePage: 3']);
            expect(getFirstColumn(root)).toEqual(['Eve']);
        });

        it('shows the last page, and says so, when it is created with a page that does not exist', async () => {
            const { root, events } = await renderRecordingTable({
                data,
                columns,
                pageSize: 2,
                page: 9,
            });

            expect(getFirstColumn(root)).toEqual(['Eve']);
            expect(events).toEqual(['changePage: 3']);
        });

        it('moves to the last page, and says so, when the rows no longer fill the current one', async () => {
            const { root, events, waitForChanges, setProps } =
                await renderRecordingTable({
                    data,
                    columns,
                    pageSize: 2,
                    page: 3,
                });

            setProps({ data: data.slice(0, 3) });
            await waitForChanges();

            expect(getFirstColumn(root)).toEqual(['Bob']);
            expect(events).toEqual(['changePage: 2']);
        });

        it('stays on the page when the rows are sorted, and only emits `sort`', async () => {
            const { root, events, waitForChanges } = await renderRecordingTable(
                {
                    data,
                    columns,
                    pageSize: 2,
                    page: 2,
                }
            );

            clickHeader(root, 0);
            await waitForChanges();

            expect(getFirstColumn(root)).toEqual(['Cid', 'Bob']);
            expect(getCurrentPage(root)).toBe(2);
            expect(events).toEqual(['sort: name DESC']);
        });

        it('activates and selects the right rows on a later page', async () => {
            const { root, events, waitForChanges } = await renderRecordingTable(
                { data, columns, pageSize: 2, selectable: true }
            );
            clickPage(root, 2);
            await waitForChanges();
            events.length = 0;

            clickCell(root, 0);
            clickCheckbox(root, 1);
            await waitForChanges();

            expect(events).toEqual(['activate: 3', 'select: 4']);
        });

        it('stays on the page it moved to when the rows come back', async () => {
            const { root, events, waitForChanges, setProps } =
                await renderRecordingTable({
                    data,
                    columns,
                    pageSize: 2,
                    page: 3,
                });

            setProps({ data: data.slice(0, 3) });
            await waitForChanges();
            setProps({ data: data });
            await waitForChanges();

            expect(getFirstColumn(root)).toEqual(['Bob', 'Dee']);
            expect(events).toEqual(['changePage: 2']);
        });

        it('shows all rows and warns when `pageSize` is not a whole number above 0', async () => {
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
            const { root } = await renderTable({
                data,
                columns,
                pageSize: 1.5,
            });

            expect(getRows(root)).toHaveLength(5);
            expect(getPagination(root)).toBeNull();
            expect(warn).toHaveBeenCalledTimes(1);
            expect(warn.mock.calls[0][0]).toContain('`pageSize`');
        });

        it('shows all rows and warns when `pageSize` is not a number', async () => {
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
            const { root } = await renderTable({
                data,
                columns,
                pageSize: NaN,
            });

            expect(getRows(root)).toHaveLength(5);
            expect(getPagination(root)).toBeNull();
            expect(warn).toHaveBeenCalledTimes(1);
            expect(warn.mock.calls[0][0]).toContain('`pageSize`');
        });

        it('asks for the first page and warns when `page` is below 1', async () => {
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
            const { events } = await renderRecordingTable({
                mode: 'remote',
                data,
                columns,
                pageSize: 2,
                totalRows: 5,
                page: 0,
            });

            expect(events).toEqual(['load: page 1, ']);
            expect(warn).toHaveBeenCalledTimes(1);
            expect(warn.mock.calls[0][0]).toContain('`page`');
        });
    });

    describe('remote mode', () => {
        const remote = () => ({
            mode: 'remote',
            columns,
            data: data.slice(0, 2),
            pageSize: 2,
            totalRows: 5,
        });

        it('asks for the first page when it is created', async () => {
            const { events } = await renderRecordingTable(remote());

            expect(events).toEqual(['load: page 1, ']);
        });

        it('asks for the page and sorting it was created with', async () => {
            const { root, events } = await renderRecordingTable({
                ...remote(),
                page: 2,
                sorting: [{ column: columns[1], direction: 'ASC' }],
            });

            expect(events).toEqual(['load: page 2, age ASC']);
            expect(getSortDirection(root, 1)).toBe('ascending');
        });

        it('keeps the pagination on a later page that comes back empty while the total is unknown', async () => {
            const { root, waitForChanges, setProps } =
                await renderRecordingTable({
                    ...remote(),
                    totalRows: undefined,
                });

            setProps({ page: 2, data: [] });
            await waitForChanges();

            expect(getPagination(root)).not.toBeNull();
        });

        it('asks for data when it changes to remote mode', async () => {
            const { events, waitForChanges, setProps } =
                await renderRecordingTable({ ...remote(), mode: 'local' });
            events.length = 0;

            setProps({ mode: 'remote' });
            await waitForChanges();

            expect(events).toEqual(['load: page 1, ']);
        });

        it('asks once for the new page when it changes to remote mode and gets a new `page` at the same time', async () => {
            const { events, waitForChanges, setProps } =
                await renderRecordingTable({ ...remote(), mode: 'local' });
            events.length = 0;

            setProps({ mode: 'remote', page: 2 });
            await waitForChanges();

            expect(events).toEqual(['load: page 2, ']);
        });

        it('asks again for the same data when it changes back to remote mode', async () => {
            const { events, waitForChanges, setProps } =
                await renderRecordingTable(remote());
            setProps({ mode: 'local' });
            await waitForChanges();
            events.length = 0;

            setProps({ mode: 'remote' });
            await waitForChanges();

            expect(events).toEqual(['load: page 1, ']);
        });

        it('asks for data, and shows all rows it gets without a pagination, when it has no `pageSize`', async () => {
            const { root, events } = await renderRecordingTable({
                ...remote(),
                data: data,
                pageSize: undefined,
            });

            expect(events).toEqual(['load: page 1, ']);
            expect(getRows(root)).toHaveLength(5);
            expect(getPagination(root)).toBeNull();
        });

        it('asks once for another page after sorting', async () => {
            const { root, events, waitForChanges } =
                await renderRecordingTable(remote());
            clickHeader(root, 0);
            await waitForChanges();
            events.length = 0;

            clickPage(root, 2);
            await waitForChanges();

            expect(events).toEqual([
                'changePage: 2',
                'load: page 2, name DESC',
            ]);
        });

        it('shows the rows in the order they are given, without sorting them', async () => {
            const serverSortedData = [1, 2, 10, 11, 20].map((order) => ({
                id: order,
                order: order,
            }));
            const { root, waitForChanges, setProps } = await renderTable({
                mode: 'remote',
                data: [...serverSortedData].reverse(),
                columns: [{ field: 'order', title: 'Order' }],
            });
            root.addEventListener('load', (event: CustomEvent) => {
                if (event.detail.sorters.length > 0) {
                    setProps({ data: serverSortedData });
                }
            });

            clickHeader(root, 0);
            await waitForChanges();

            expect(getFirstColumn(root)).toEqual(['1', '2', '10', '11', '20']);
            expect(getSortDirection(root, 0)).toBe('descending');
        });

        it('asks once for sorted data when a header is clicked on the first page', async () => {
            const { root, events, waitForChanges } =
                await renderRecordingTable(remote());
            events.length = 0;

            clickHeader(root, 0);
            await waitForChanges();

            expect(events).toEqual(['load: page 1, name DESC']);
        });

        it('goes back to the first page when a header is clicked, and asks once for sorted data', async () => {
            const { root, events, waitForChanges } = await renderRecordingTable(
                { ...remote(), page: 2 }
            );
            events.length = 0;

            clickHeader(root, 0);
            await waitForChanges();

            expect(events).toEqual([
                'changePage: 1',
                'load: page 1, name DESC',
            ]);
        });

        it('asks for a page when it is picked in the pagination', async () => {
            const { root, events, waitForChanges } =
                await renderRecordingTable(remote());
            events.length = 0;

            clickPage(root, 2);
            await waitForChanges();

            expect(events).toEqual(['changePage: 2', 'load: page 2, ']);
            expect(getCurrentPage(root)).toBe(2);
        });

        it('does not ask again when the `page` prop follows a page picked in the pagination', async () => {
            const { root, events, waitForChanges, setProps } =
                await renderRecordingTable(remote());
            clickPage(root, 2);
            await waitForChanges();
            events.length = 0;

            setProps({ page: 2 });
            await waitForChanges();

            expect(events).toEqual([]);
            expect(getCurrentPage(root)).toBe(2);
        });

        it('asks for a page again after a listener changed the `load` it was given', async () => {
            const { root, events, waitForChanges } =
                await renderRecordingTable(remote());
            root.addEventListener('load', (event: CustomEvent) => {
                event.detail.page = 1;
            });
            clickPage(root, 2);
            await waitForChanges();
            events.length = 0;

            clickPage(root, 1);
            await waitForChanges();

            expect(events).toEqual(['changePage: 1', 'load: page 1, ']);
        });

        it('asks for a page when the `page` prop changes', async () => {
            const { events, waitForChanges, setProps } =
                await renderRecordingTable(remote());
            events.length = 0;

            setProps({ page: 3 });
            await waitForChanges();

            expect(events).toEqual(['load: page 3, ']);
        });

        it('asks once for the first page when the `sorting` prop changes', async () => {
            const { events, waitForChanges, setProps } =
                await renderRecordingTable({ ...remote(), page: 2 });
            events.length = 0;

            setProps({ sorting: [{ column: columns[0], direction: 'DESC' }] });
            await waitForChanges();

            expect(events).toEqual([
                'changePage: 1',
                'load: page 1, name DESC',
            ]);
        });

        it.each([
            ['`page` before `sorting`', ['page', 'sorting']],
            ['`sorting` before `page`', ['sorting', 'page']],
        ])(
            'asks once for the given page when %s change together',
            async (_, order) => {
                const { events, waitForChanges, setProps } =
                    await renderRecordingTable({ ...remote(), page: 2 });
                events.length = 0;
                const props = {
                    page: 3,
                    sorting: [{ column: columns[0], direction: 'DESC' }],
                };

                setProps(
                    Object.fromEntries(order.map((name) => [name, props[name]]))
                );
                await waitForChanges();

                expect(events).toEqual(['load: page 3, name DESC']);
            }
        );

        it('goes to the first page when `sorting` changes after a new `page` was shown', async () => {
            const { events, waitForChanges, setProps } =
                await renderRecordingTable(remote());
            setProps({ page: 3 });
            await waitForChanges();
            events.length = 0;

            setProps({ sorting: [{ column: columns[0], direction: 'DESC' }] });
            await waitForChanges();

            expect(events).toEqual([
                'changePage: 1',
                'load: page 1, name DESC',
            ]);
        });

        it('asks once, for the last page, when the `page` prop is beyond it', async () => {
            const { root, events, waitForChanges, setProps } =
                await renderRecordingTable(remote());
            events.length = 0;

            setProps({ page: 5 });
            await waitForChanges();

            expect(events).toEqual(['changePage: 3', 'load: page 3, ']);
            expect(getCurrentPage(root)).toBe(3);
        });

        it('asks once, for the last page, when a `page` beyond it is given together with a new `sorting`', async () => {
            const { events, waitForChanges, setProps } =
                await renderRecordingTable(remote());
            events.length = 0;

            setProps({
                page: 5,
                sorting: [{ column: columns[0], direction: 'DESC' }],
            });
            await waitForChanges();

            expect(events).toEqual([
                'changePage: 3',
                'load: page 3, name DESC',
            ]);
        });

        it('shows its page in the pagination when rows arrive in an empty table and `totalRows` is 0', async () => {
            const { root, waitForChanges, setProps } = await renderTable({
                ...remote(),
                page: 2,
                data: [],
                totalRows: 0,
            });

            setProps({ data: data.slice(2, 4) });
            await waitForChanges();

            expect(getCurrentPage(root)).toBe(2);
        });

        it('does not ask again when the `sorting` prop repeats what a click already asked for', async () => {
            const { root, events, waitForChanges, setProps } =
                await renderRecordingTable(remote());
            clickHeader(root, 0);
            await waitForChanges();
            events.length = 0;

            setProps({ sorting: [{ column: columns[0], direction: 'DESC' }] });
            await waitForChanges();

            expect(events).toEqual([]);
        });

        it('does not ask again when the sorted column is removed', async () => {
            const { root, events, waitForChanges, setProps } =
                await renderRecordingTable(remote());
            clickHeader(root, 0);
            await waitForChanges();
            events.length = 0;

            setProps({ columns: [columns[1]] });
            await waitForChanges();

            expect(events).toEqual([]);
        });

        it('asks for the rows again when `sorting` is emptied', async () => {
            const { events, waitForChanges, setProps } =
                await renderRecordingTable({
                    ...remote(),
                    sorting: [{ column: columns[0], direction: 'ASC' }],
                });
            events.length = 0;

            setProps({ sorting: [] });
            await waitForChanges();

            expect(events).toEqual(['load: page 1, ']);
        });

        it('emits nothing when it is given new data', async () => {
            const { root, events, waitForChanges, setProps } =
                await renderRecordingTable(remote());
            events.length = 0;

            setProps({ data: data.slice(2, 4) });
            await waitForChanges();

            expect(events).toEqual([]);
            expect(getFirstColumn(root)).toEqual(['Bob', 'Dee']);
        });

        it('stays on the page, and emits nothing, when `totalRows` changes', async () => {
            const { root, events, waitForChanges, setProps } =
                await renderRecordingTable({ ...remote(), page: 2 });
            events.length = 0;

            setProps({ totalRows: 50 });
            await waitForChanges();

            expect(events).toEqual([]);
            expect(getCurrentPage(root)).toBe(2);
        });

        it('shows as many pages as `totalRows` and `pageSize` give', async () => {
            const { root } = await renderTable({ ...remote(), totalRows: 7 });

            expect(getPageCount(root)).toBe(4);
        });

        it('takes a full page as a sign of more pages when `totalRows` is 0', async () => {
            const { root } = await renderTable({ ...remote(), totalRows: 0 });

            expect(getPageCount(root)).toBe(1);
            expect(root.classList.contains('has-pagination')).toBe(true);
        });

        it('takes a full page as a sign of more pages when `totalRows` is missing', async () => {
            const { root } = await renderTable({
                ...remote(),
                totalRows: undefined,
            });

            expect(getPageCount(root)).toBe(1);
            expect(root.classList.contains('has-pagination')).toBe(true);
        });

        it('shows a spinner and no empty message while loading', async () => {
            const { root, waitForChanges, setProps } = await renderTable({
                ...remote(),
                data: [],
                emptyMessage: 'Nothing here',
                loading: true,
            });

            expect(isLoading(root)).toBe(true);
            expect(getEmptyMessage(root)).toBeNull();

            setProps({ loading: false });
            await waitForChanges();

            expect(isLoading(root)).toBe(false);
            expect(getEmptyMessage(root)).toBe('Nothing here');
        });

        it('scrolls back to the first row when a header is clicked', async () => {
            const manyRows = Array.from({ length: 60 }, (_, index) => ({
                id: index,
                name: `Row ${index}`,
                age: index,
            }));
            const { root, waitForChanges } = await renderTable({
                ...remote(),
                data: manyRows,
                pageSize: 60,
                totalRows: 200,
            });
            const scrollContainer = getScrollContainer(root);
            scrollContainer.scrollTop = 500;

            clickHeader(root, 0);
            await waitForChanges();

            expect(scrollContainer.scrollTop).toBe(0);
        });

        it('stays where it was scrolled sideways when a header is clicked or the page changes', async () => {
            const wideRows = Array.from({ length: 4 }, (_, index) => ({
                id: index,
                name: 'A name that is much too long to fit '.repeat(5),
                age: index,
            }));
            const { root, waitForChanges, setProps } =
                await renderRecordingTable({
                    ...remote(),
                    data: wideRows,
                });
            const scrollContainer = getScrollContainer(root);
            scrollContainer.scrollLeft = 80;
            expect(scrollContainer.scrollLeft).toBe(80);

            clickHeader(root, 1);
            await waitForChanges();
            expect(scrollContainer.scrollLeft).toBe(80);

            setProps({ page: 2, data: wideRows.slice(2) });
            await waitForChanges();
            expect(scrollContainer.scrollLeft).toBe(80);
        });

        it('keeps a sorter that has no column, and asks for it with the next page', async () => {
            const { root, events, waitForChanges, setProps } =
                await renderRecordingTable({
                    ...remote(),
                    sorting: [
                        {
                            column: { field: 'city', title: 'City' },
                            direction: 'ASC',
                        },
                    ],
                });
            events.length = 0;

            setProps({ columns: [{ ...columns[1] }, { ...columns[0] }] });
            await waitForChanges();
            expect(events).toEqual([]);

            clickPage(root, 2);
            await waitForChanges();
            expect(events).toEqual(['changePage: 2', 'load: page 2, city ASC']);
        });

        it('counts the number of rows as unknown and warns when `totalRows` is not a whole number', async () => {
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
            const { root } = await renderTable({ ...remote(), totalRows: -1 });

            expect(getShownPagination(root).totalItems).toBeNull();
            expect(warn).toHaveBeenCalledTimes(1);
            expect(warn.mock.calls[0][0]).toContain('`totalRows`');
        });

        it('leaves a page that no longer exists when `totalRows` shrinks', async () => {
            const { events, waitForChanges, setProps } =
                await renderRecordingTable({ ...remote(), page: 3 });
            events.length = 0;

            setProps({ totalRows: 2 });
            await waitForChanges();

            expect(events).toEqual(['changePage: 1', 'load: page 1, ']);
        });

        it('waits until loading is over before it leaves a page that no longer exists', async () => {
            const { root, events, waitForChanges, setProps } =
                await renderRecordingTable({ ...remote(), page: 3 });
            events.length = 0;

            setProps({ loading: true, totalRows: 4 });
            await waitForChanges();
            expect(events).toEqual([]);
            expect(getCurrentPage(root)).toBe(3);

            setProps({ loading: false });
            await waitForChanges();
            expect(events).toEqual(['changePage: 2', 'load: page 2, ']);
            expect(getCurrentPage(root)).toBe(2);
            expect(getPageButtons(root)).toHaveLength(2);
        });

        it('leaves the last page, without a `select`, when its selected rows are removed and the selection is emptied', async () => {
            const { root, events, waitForChanges, setProps } =
                await renderRecordingTable({
                    ...remote(),
                    selectable: true,
                    page: 3,
                    data: data.slice(4),
                });
            clickCheckbox(root, 0);
            await waitForChanges();
            expect(root.classList.contains('has-selection')).toBe(true);
            events.length = 0;

            setProps({ selection: [], loading: true });
            await waitForChanges();
            setProps({ loading: false, data: [], totalRows: 4 });
            await waitForChanges();
            expect(events).toEqual(['changePage: 2', 'load: page 2, ']);

            setProps({ data: data.slice(2, 4), page: 2 });
            await waitForChanges();

            expect(events).toEqual(['changePage: 2', 'load: page 2, ']);
            expect(getCurrentPage(root)).toBe(2);
            expect(root.classList.contains('has-selection')).toBe(false);
            expect(getSelectAllState(root).checked).toBe(false);
            expect(getCheckedRows(root)).toEqual([false, false]);
        });

        it('stays on its page, without an event, when some of its selected rows are removed and the selection is emptied', async () => {
            const { root, events, waitForChanges, setProps } =
                await renderRecordingTable({
                    ...remote(),
                    selectable: true,
                    page: 2,
                    data: data.slice(2, 4),
                });
            clickCheckbox(root, 0);
            await waitForChanges();
            events.length = 0;

            setProps({ selection: [], loading: true });
            await waitForChanges();
            setProps({ loading: false, data: [data[3]], totalRows: 4 });
            await waitForChanges();

            expect(events).toEqual([]);
            expect(getCurrentPage(root)).toBe(2);
            expect(root.classList.contains('has-selection')).toBe(false);
            expect(getSelectAllState(root).checked).toBe(false);
            expect(getCheckedRows(root)).toEqual([false]);
        });

        it('keeps showing its page in the pagination while the rows are loading and `totalRows` is not known', async () => {
            const { root, waitForChanges, setProps } =
                await renderRecordingTable({ ...remote(), page: 3 });

            setProps({ loading: true, data: [], totalRows: 0 });
            await waitForChanges();
            expect(getCurrentPage(root)).toBe(3);

            setProps({ loading: false, data: data.slice(4), totalRows: 0 });
            await waitForChanges();
            expect(getCurrentPage(root)).toBe(3);
        });

        it('stays on its page while `totalRows` is 0, which counts as not known yet', async () => {
            const { events, waitForChanges, setProps } =
                await renderRecordingTable({ ...remote(), page: 3 });
            events.length = 0;

            setProps({ loading: true, data: [], totalRows: 0 });
            await waitForChanges();
            expect(events).toEqual([]);

            setProps({ loading: false, data: data.slice(4), totalRows: 5 });
            await waitForChanges();
            expect(events).toEqual([]);
        });
    });

    describe('row selection', () => {
        const selectable = () => ({ data, columns, selectable: true });

        it('adds a checkbox to each row, and one to select all', async () => {
            const { root } = await renderTable(selectable());

            expect(getSelectAll(root)).not.toBeNull();
            expect(getCheckedRows(root)).toEqual([
                false,
                false,
                false,
                false,
                false,
            ]);
            expect(getHeaderTitles(root)).toEqual(['Name', 'Age']);
        });

        it('adds the checkboxes when `selectable` is turned on later, and removes them when it is turned off', async () => {
            const { root, waitForChanges, setProps } = await renderTable({
                data,
                columns,
            });
            const getCheckboxCells = () =>
                getTable(root).shadowRoot.querySelectorAll('.select');
            expect(getCheckboxCells()).toHaveLength(0);

            setProps({ selectable: true });
            await waitForChanges();
            clickCheckbox(root, 1);
            await waitForChanges();

            expect(getCheckedRows(root)).toEqual([
                false,
                true,
                false,
                false,
                false,
            ]);

            setProps({ selectable: false });
            await waitForChanges();

            expect(getCheckboxCells()).toHaveLength(0);
            expect(root.classList.contains('has-selection')).toBe(false);
        });

        it('selects the right row, and keeps it selected when the rows are sorted, when the rows have no `id`', async () => {
            const select = vi.fn();
            const rows = data.map(({ name, age }) => ({ name, age }));
            const { root, waitForChanges } = await renderTable({
                data: rows,
                columns,
                selectable: true,
                onSelect: select,
            });

            clickCheckbox(root, 1);
            await waitForChanges();

            expect(select).toHaveBeenCalledTimes(1);
            expect(select.mock.calls[0][0].detail).toHaveLength(1);
            expect(select.mock.calls[0][0].detail[0]).toBe(rows[1]);

            clickHeader(root, 0);
            await waitForChanges();

            expect(getFirstColumn(root)).toEqual([
                'Eve',
                'Dee',
                'Cid',
                'Bob',
                'Ann',
            ]);
            expect(getCheckedRows(root)).toEqual([
                false,
                false,
                false,
                false,
                true,
            ]);
        });

        it('keeps text from being selected when a checkbox cell is pressed with shift held', async () => {
            const { root } = await renderTable(selectable());
            const isPrevented = (shiftKey: boolean) => {
                const event = new MouseEvent('mousedown', {
                    bubbles: true,
                    cancelable: true,
                    composed: true,
                    shiftKey: shiftKey,
                });
                getCheckboxCell(root, 1).dispatchEvent(event);

                return event.defaultPrevented;
            };

            expect(isPrevented(false)).toBe(false);
            expect(isPrevented(true)).toBe(true);
        });

        it('labels the checkboxes in the `language` it is given', async () => {
            const { root } = await renderTable({
                ...selectable(),
                language: 'sv',
            });

            expect(getSelectAllState(root).label).toBe('Markera alla rader');
            expect(getRowCheckboxLabel(root, 0)).toBe('Markera denna rad');
        });

        it('selects a row when its checkbox is clicked, without activating it', async () => {
            const { root, events, waitForChanges } =
                await renderRecordingTable(selectable());

            clickCheckbox(root, 0);
            await waitForChanges();

            expect(events).toEqual(['select: 1']);
            expect(getCheckedRows(root)[0]).toBe(true);
            expect(getActiveRows(root)).toEqual([]);
        });

        it('selects the row whose checkbox was clicked when a listener in that cell gives the rows in another order', async () => {
            const { root, events, waitForChanges, setProps } =
                await renderRecordingTable(selectable());
            const checkbox = getRowCheckbox(root, 0);
            checkbox.addEventListener('click', () => {
                setProps({ data: [...data].reverse() });
            });

            click(checkbox);
            await waitForChanges();

            expect(events).toEqual(['select: 1']);

            clickCheckbox(root, 2, { shiftKey: true });
            await waitForChanges();

            expect(events.at(-1)).toBe('select: 1, 3');
        });

        it('ignores a checkbox click after a listener in that cell turned selection off', async () => {
            const { root, events, waitForChanges, setProps } =
                await renderRecordingTable(selectable());
            const errors: unknown[] = [];
            const recordError = (event: ErrorEvent) => {
                errors.push(event.error);
            };
            globalThis.addEventListener('error', recordError);
            const checkbox = getRowCheckbox(root, 0);
            checkbox.addEventListener('click', () => {
                setProps({ selectable: false });
            });

            click(checkbox);
            await waitForChanges();
            globalThis.removeEventListener('error', recordError);

            expect(errors).toEqual([]);
            expect(
                events.filter((event) => event.startsWith('activate'))
            ).toEqual([]);
            expect(getRow(root, 0).querySelector('limel-checkbox')).toBeNull();
        });

        it('emits the selected rows themselves', async () => {
            const select = vi.fn();
            const { root, waitForChanges } = await renderTable({
                ...selectable(),
                onSelect: select,
            });

            clickCheckbox(root, 1);
            await waitForChanges();

            expect(select.mock.calls[0][0].detail[0]).toBe(data[1]);
        });

        it('selects a row whose id is 0', async () => {
            const { root, events, waitForChanges } = await renderRecordingTable(
                { ...selectable(), data: [{ id: 0, name: 'Zed' }, ...data] }
            );

            clickCheckbox(root, 0);
            await waitForChanges();

            expect(events).toEqual(['select: 0']);
            expect(getCheckedRows(root)[0]).toBe(true);
        });

        it('selects a range on a shift-click', async () => {
            const { root, events, waitForChanges } =
                await renderRecordingTable(selectable());

            clickCheckbox(root, 0);
            clickCheckbox(root, 3, { shiftKey: true });
            clickCheckbox(root, 1);
            await waitForChanges();

            expect(events).toEqual([
                'select: 1',
                'select: 1, 2, 3, 4',
                'select: 1, 3, 4',
            ]);
        });

        it('selects a range of the rows as they are sorted', async () => {
            const { root, events, waitForChanges } =
                await renderRecordingTable(selectable());
            clickHeader(root, 0);
            await waitForChanges();
            events.length = 0;

            clickCheckbox(root, 0);
            clickCheckbox(root, 2, { shiftKey: true });
            await waitForChanges();

            expect(getFirstColumn(root).slice(0, 3)).toEqual([
                'Eve',
                'Dee',
                'Cid',
            ]);
            expect(events).toEqual(['select: 5', 'select: 5, 4, 1']);
        });

        it('selects all rows, and clears the selection, from the header', async () => {
            const { root, events, waitForChanges } =
                await renderRecordingTable(selectable());

            clickSelectAll(root);
            await waitForChanges();

            expect(getCheckedRows(root)).toEqual([
                true,
                true,
                true,
                true,
                true,
            ]);
            expect(isSelectAllShownChecked(root)).toBe(true);

            clickSelectAll(root);
            await waitForChanges();

            expect(getCheckedRows(root)).toEqual([
                false,
                false,
                false,
                false,
                false,
            ]);
            expect(events).toEqual([
                'select: 1, 2, 3, 4, 5',
                'selectAll: true',
                'select: ',
                'selectAll: false',
            ]);
        });

        it('selects the rows of all pages from the header', async () => {
            const { root, events, waitForChanges } = await renderRecordingTable(
                { ...selectable(), pageSize: 2 }
            );

            clickSelectAll(root);
            await waitForChanges();

            expect(events).toEqual([
                'select: 1, 2, 3, 4, 5',
                'selectAll: true',
            ]);
        });

        it('shows the selection it is created with, and emits nothing', async () => {
            const { root, events } = await renderRecordingTable({
                ...selectable(),
                selection: [data[1], data[3]],
            });

            expect(getCheckedRows(root)).toEqual([
                false,
                true,
                false,
                true,
                false,
            ]);
            expect(getSelectAllState(root)).toMatchObject({
                checked: true,
                indeterminate: true,
            });
            expect(events).toEqual([]);
        });

        it('shows the selection given as `selection`, and emits nothing', async () => {
            const { root, events, setProps, waitForChanges } =
                await renderRecordingTable(selectable());

            setProps({ selection: [data[4]] });
            await waitForChanges();

            expect(getCheckedRows(root)).toEqual([
                false,
                false,
                false,
                false,
                true,
            ]);
            expect(events).toEqual([]);
        });

        it('finds the selected rows by their id when the row objects are new', async () => {
            const { root, setProps, waitForChanges } = await renderTable({
                ...selectable(),
                selection: [{ ...data[4] }],
                activeRow: { id: 2 },
            });

            setProps({ data: data.map((row) => ({ ...row })) });
            await waitForChanges();

            expect(getCheckedRows(root)[4]).toBe(true);
            expect(getActiveRows(root)).toEqual([1]);
        });

        it('keeps the selection when the same rows come in another order', async () => {
            const { root, events, waitForChanges, setProps } =
                await renderRecordingTable({
                    ...selectable(),
                    selection: [data[1]],
                });
            clickCheckbox(root, 0);
            await waitForChanges();

            setProps({ data: [...data].reverse() });
            await waitForChanges();

            expect(getCheckedRows(root)).toEqual([
                false,
                false,
                false,
                true,
                true,
            ]);
            expect(events).toEqual(['select: 2, 1']);
        });

        it('clears the selection when the rows are replaced and the consumer gives none', async () => {
            const { root, setProps, waitForChanges } =
                await renderTable(selectable());
            clickCheckbox(root, 0);
            clickCheckbox(root, 1);
            await waitForChanges();

            setProps({
                data: [
                    { id: 10, name: 'New' },
                    { id: 11, name: 'Rows' },
                ],
            });
            await waitForChanges();

            expect(root.classList.contains('has-selection')).toBe(false);
            expect(getSelectAllState(root).checked).toBe(false);
            expect(getCheckedRows(root)).toEqual([false, false]);
        });

        it('marks the host with `has-selection` while rows are selected', async () => {
            const { root, setProps, waitForChanges } =
                await renderTable(selectable());
            expect(root.classList.contains('has-selection')).toBe(false);

            setProps({ selection: [data[0]] });
            await waitForChanges();
            expect(root.classList.contains('has-selection')).toBe(true);

            setProps({ selection: [] });
            await waitForChanges();
            expect(root.classList.contains('has-selection')).toBe(false);
        });

        it('disables the "select all" checkbox when there are no rows', async () => {
            const { root } = await renderTable({ ...selectable(), data: [] });

            expect(getSelectAllState(root).disabled).toBe(true);
        });

        it('shows the selection that a `select` listener sets while "select all" is clicked', async () => {
            const select = vi.fn((event: CustomEvent) => {
                (event.target as HTMLLimelTableNextElement).selection = [];
            });
            const { root, waitForChanges } = await renderTable({
                ...selectable(),
                selection: [],
                onSelect: select,
            });

            clickSelectAll(root);
            await waitForChanges();

            expect(select).toHaveBeenCalledTimes(1);
            expect(select.mock.calls[0][0].detail).toEqual(data);

            expect(getCheckedRows(root)).toEqual([
                false,
                false,
                false,
                false,
                false,
            ]);
        });

        it('starts a new range after sorting, where the rows have new places', async () => {
            const { root, events, waitForChanges } =
                await renderRecordingTable(selectable());
            clickCheckbox(root, 0);
            clickHeader(root, 0);
            await waitForChanges();
            events.length = 0;

            clickCheckbox(root, 3, { shiftKey: true });
            await waitForChanges();

            expect(getFirstColumn(root)[3]).toBe('Bob');
            expect(events).toEqual(['select: 1, 3']);
        });

        it('starts a new range after `data` gives the same rows in another order', async () => {
            const { root, events, waitForChanges, setProps } =
                await renderRecordingTable(selectable());
            clickCheckbox(root, 0);
            setProps({ data: [...data].reverse() });
            await waitForChanges();
            events.length = 0;

            clickCheckbox(root, 3, { shiftKey: true });
            await waitForChanges();

            expect(events).toEqual(['select: 1, 2']);
        });

        it('starts a new range after new `data` moves a row in a sorted table', async () => {
            const { root, events, waitForChanges, setProps } =
                await renderRecordingTable(selectable());
            clickHeader(root, 0);
            await waitForChanges();
            const namesBefore = getFirstColumn(root);
            clickCheckbox(root, 0);
            await waitForChanges();
            const firstRow = data.find((row) => row.name === namesBefore[0]);
            setProps({
                data: data.map((row) =>
                    row === firstRow ? { ...row, name: 'Aaa' } : row
                ),
            });
            await waitForChanges();
            events.length = 0;

            expect(getFirstColumn(root)[0]).not.toBe('Aaa');
            const shiftClickedRow = data.find(
                (row) => row.name === getFirstColumn(root)[2]
            );
            clickCheckbox(root, 2, { shiftKey: true });
            await waitForChanges();

            expect(events).toEqual([
                `select: ${firstRow.id}, ${shiftClickedRow.id}`,
            ]);
        });

        it('keeps a selected row that is not among the rows it shows', async () => {
            const { root, events, waitForChanges } = await renderRecordingTable(
                {
                    ...selectable(),
                    mode: 'remote',
                    selection: [{ id: 99, name: 'Zoe', age: 1 }],
                }
            );
            events.length = 0;

            clickCheckbox(root, 0);
            await waitForChanges();

            expect(events).toEqual(['select: 99, 1']);
        });

        it('shows the "select all" checkbox as partly ticked while a row it shows is not selected', async () => {
            const { root } = await renderTable({
                ...selectable(),
                mode: 'remote',
                data: data.slice(0, 2),
                selection: [
                    { id: 98, name: 'Yan' },
                    { id: 99, name: 'Zoe' },
                ],
            });

            expect(getSelectAllState(root)).toMatchObject({
                checked: true,
                indeterminate: true,
            });
        });

        it('shows the checkboxes in full when the table has a selection', async () => {
            const { root, setProps, waitForChanges } =
                await renderTable(selectable());

            setProps({ selection: [data[1]] });
            await waitForChanges();
            await waitForTransitions(root);

            expect(getComputedStyle(getRowCheckbox(root, 0)).opacity).toBe('1');
        });

        it('lines up the "select all" checkbox with the checkboxes in the rows', async () => {
            const { root } = await renderTable(selectable());

            expect(getSelectAll(root).getBoundingClientRect().left).toBe(
                getRowCheckbox(root, 0).getBoundingClientRect().left
            );
        });

        it('keeps the checkboxes half a rem in from the left edge of the table', async () => {
            const { root } = await renderTable(selectable());
            const rem = Number.parseFloat(
                getComputedStyle(document.documentElement).fontSize
            );

            expect(
                getRowCheckbox(root, 0).getBoundingClientRect().left -
                    root.getBoundingClientRect().left
            ).toBe(rem / 2);
        });

        it('paints the checkbox cell in the colour of its row, also when the row is active', async () => {
            const { root } = await renderTable({
                ...selectable(),
                class: 'has-interactive-rows',
                activeRow: { id: 2 },
                style: {
                    '--contrast-100': '250, 250, 250',
                    '--contrast-200': '240, 240, 240',
                    '--mdc-theme-primary': 'rgb(0, 128, 128)',
                },
            });
            await waitForTransitions(root);
            const getColours = (rowIndex: number) => ({
                row: getRowBackground(getRow(root, rowIndex)),
                cell: getComputedStyle(
                    getCheckboxCell(root, rowIndex),
                    '::before'
                ).backgroundColor,
            });
            const plain = getColours(0);
            const active = getColours(1);

            expect(plain.cell).toBe(plain.row);
            expect(active.cell).toBe(active.row);
            expect(active.row).not.toBe(plain.row);
        });

        it('shows only the vertical fade on the drag-handle cell when a checkbox cell follows it', async () => {
            const getFades = (root: HTMLElement) =>
                getComputedStyle(
                    found(
                        getRow(root, 1).querySelector('.drag'),
                        'drag-handle cell'
                    ),
                    '::before'
                ).maskImage.match(/linear-gradient/g);

            const alone = await renderTable({
                data,
                columns,
                movableRows: true,
            });
            expect(getFades(alone.root)).toHaveLength(2);

            const { root } = await renderTable({
                ...selectable(),
                movableRows: true,
            });
            expect(getFades(root)).toHaveLength(1);
        });

        it('leaves the hover look of a row off while the pointer is on a component in one of its cells', async () => {
            const { root } = await renderTable({
                data,
                columns: [
                    {
                        ...columns[0],
                        component: {
                            name: 'button',
                            props: { textContent: 'Open' },
                        },
                    },
                    columns[1],
                ],
                class: 'has-interactive-rows',
            });
            const button = getCellComponent(root, 1, 0, 'button');
            const isRaised = () =>
                getComputedStyle(getRow(root, 1)).zIndex === '1';

            await userEvent.hover(getCell(root, 1, 1));
            expect(isRaised()).toBe(true);

            await userEvent.hover(button);
            expect(isRaised()).toBe(false);

            await userEvent.unhover(button);
        });

        it('lets the shadows of an active row show at the edges of the checkbox cell', async () => {
            const { root } = await renderTable({
                ...selectable(),
                class: 'has-interactive-rows',
                activeRow: { id: 2 },
            });
            const layer = getComputedStyle(
                getCheckboxCell(root, 1),
                '::before'
            );

            expect(layer.maskImage.match(/linear-gradient/g)).toHaveLength(2);
            expect(layer.maskComposite).toContain('intersect');
            expect(layer.boxShadow).not.toContain('rgba(0, 0, 0');
        });
    });

    describe('active row', () => {
        it('activates the right row when the rows have no `id`', async () => {
            const activate = vi.fn();
            const rows = data.map(({ name, age }) => ({ name, age }));
            const { root, waitForChanges } = await renderTable({
                data: rows,
                columns,
                onActivate: activate,
            });

            clickCell(root, 1);
            await waitForChanges();

            expect(activate.mock.calls[0][0].detail).toBe(rows[1]);
            expect(getActiveRows(root)).toEqual([1]);

            clickCell(root, 3);
            await waitForChanges();

            expect(getActiveRows(root)).toEqual([3]);
        });

        it('activates a row when it is clicked, and deactivates it on the next click', async () => {
            const { root, events, waitForChanges } = await renderRecordingTable(
                { data, columns }
            );

            clickCell(root, 1);
            await waitForChanges();

            expect(events).toEqual(['activate: 2']);
            expect(getActiveRows(root)).toEqual([1]);

            clickCell(root, 1);
            await waitForChanges();

            expect(events).toEqual(['activate: 2', 'activate: null']);
            expect(getActiveRows(root)).toEqual([]);
        });

        it('activates another row when it is clicked', async () => {
            const { root, events, waitForChanges } = await renderRecordingTable(
                { data, columns }
            );

            clickCell(root, 1);
            clickCell(root, 3, 1);
            await waitForChanges();

            expect(events).toEqual(['activate: 2', 'activate: 4']);
            expect(getActiveRows(root)).toEqual([3]);
        });

        it('emits the row itself', async () => {
            const activate = vi.fn();
            const { root, waitForChanges } = await renderTable({
                data,
                columns,
                onActivate: activate,
            });

            clickCell(root, 2);
            await waitForChanges();

            expect(activate.mock.calls[0][0].detail).toBe(data[2]);
        });

        it('marks the row given as `activeRow`, by its id', async () => {
            const { root, events, waitForChanges, setProps } =
                await renderRecordingTable({
                    data,
                    columns,
                    activeRow: { id: 3 },
                });

            expect(getActiveRows(root)).toEqual([2]);

            setProps({ activeRow: data[0] });
            await waitForChanges();

            expect(getActiveRows(root)).toEqual([0]);
            expect(events).toEqual([]);
        });

        it('activates the right row after sorting', async () => {
            const { root, events, waitForChanges } = await renderRecordingTable(
                { data, columns }
            );
            clickHeader(root, 0);
            await waitForChanges();
            events.length = 0;

            clickCell(root, 0);
            await waitForChanges();

            expect(events).toEqual(['activate: 5']);
        });

        it('activates a row when a component inside a cell is clicked', async () => {
            const { root, events, waitForChanges } = await renderRecordingTable(
                {
                    data,
                    columns: [{ ...columns[0], component: { name: 'button' } }],
                }
            );

            click(getCellComponent(root, 0, 0, 'button'));
            await waitForChanges();

            expect(events).toEqual(['activate: 1']);
        });

        it('activates the row that was clicked when a listener in its cell removes the row', async () => {
            const { root, events, waitForChanges, setProps } =
                await renderRecordingTable({ data, columns });
            const cell = getCell(root, 0);
            cell.addEventListener('click', () => {
                setProps({ data: data.slice(1) });
            });

            click(cell);
            await waitForChanges();

            expect(events).toEqual(['activate: 1']);
        });

        it('does not activate a row when a click inside a cell was cancelled', async () => {
            const { root, events, waitForChanges } = await renderRecordingTable(
                {
                    data,
                    columns: [
                        {
                            ...columns[0],
                            component: {
                                name: 'a',
                                props: {
                                    onClick: (event: Event) =>
                                        event.preventDefault(),
                                },
                            },
                        },
                    ],
                }
            );

            click(getCellComponent(root, 0, 0, 'a'));
            await waitForChanges();

            expect(events).toEqual([]);
        });

        it('does not activate a row when its checkbox is clicked', async () => {
            const { root, events, waitForChanges } = await renderRecordingTable(
                { data, columns, selectable: true }
            );

            clickCheckbox(root, 2);
            await waitForChanges();

            expect(events).toEqual(['select: 3']);
        });
    });

    describe('keyboard', () => {
        const press = (
            element: HTMLElement,
            key: string,
            options: KeyboardEventInit = {}
        ) => {
            const event = new KeyboardEvent('keydown', {
                key: key,
                bubbles: true,
                cancelable: true,
                ...options,
            });
            element.dispatchEvent(event);

            return event;
        };
        const getRowsInTabOrder = (root: HTMLElement) =>
            getRows(root)
                .map((row, index) => (row.tabIndex === 0 ? index : -1))
                .filter((index) => index !== -1);

        it('has one row in the tab order, the first one', async () => {
            const { root } = await renderTable({ data, columns });

            expect(getRowsInTabOrder(root)).toEqual([0]);
        });

        it('has the active row in the tab order', async () => {
            const { root } = await renderTable({
                data,
                columns,
                activeRow: { id: 3 },
            });

            expect(getRowsInTabOrder(root)).toEqual([2]);
        });

        it('moves the focus between rows with the arrow keys', async () => {
            const { root, waitForChanges } = await renderTable({
                data,
                columns,
            });
            getRow(root, 0).focus();

            press(getRow(root, 0), 'ArrowDown');
            await waitForChanges();

            expect(getTable(root).shadowRoot.activeElement).toBe(
                getRow(root, 1)
            );
            expect(getRowsInTabOrder(root)).toEqual([1]);

            press(getRow(root, 1), 'ArrowUp');
            await waitForChanges();

            expect(getTable(root).shadowRoot.activeElement).toBe(
                getRow(root, 0)
            );
        });

        it('keeps the focused row in the tab order when the table is drawn again', async () => {
            const { root, waitForChanges, setProps } = await renderTable({
                data,
                columns,
            });
            getRow(root, 2).focus();

            setProps({ data: [...data] });
            await waitForChanges();

            expect(getRowsInTabOrder(root)).toEqual([2]);
        });

        it('keeps the tab order at the same place when the focused row is removed', async () => {
            const { root, waitForChanges, setProps } = await renderTable({
                data,
                columns,
            });
            getRow(root, 2).focus();

            setProps({ data: data.filter((row) => row.id !== 3) });
            await waitForChanges();

            expect(getRowsInTabOrder(root)).toEqual([2]);
        });

        it('does nothing when another key is pressed on a focused row', async () => {
            const { root, events, waitForChanges } = await renderRecordingTable(
                { data, columns }
            );

            press(getRow(root, 1), 'a');
            await waitForChanges();

            expect(events).toEqual([]);
        });

        it('keeps the focus on a row that moves when the rows come in another order', async () => {
            const { root, waitForChanges, setProps } = await renderTable({
                data,
                columns,
            });
            getRow(root, 0).focus();

            setProps({ data: [...data].reverse() });
            await waitForChanges();

            expect(getFirstColumn(root).at(-1)).toBe(data[0].name);
            expect(getTable(root).shadowRoot.activeElement).toBe(
                getRows(root).at(-1)
            );
        });

        it('keeps the focus on a row that moves when there are fewer rows than before', async () => {
            const { root, waitForChanges, setProps } = await renderTable({
                data,
                columns,
            });
            getRows(root).at(-1).focus();

            setProps({ data: [data.at(-1), ...data.slice(1, -1)] });
            await waitForChanges();

            expect(getFirstColumn(root)[0]).toBe(data.at(-1).name);
            expect(getTable(root).shadowRoot.activeElement).toBe(
                getRow(root, 0)
            );
        });

        it('leaves a key alone that is pressed on a row of a table that a cell draws inside itself', async () => {
            const tagName = 'test-cell-with-a-focusable-row';
            defineElementThatDraws(
                tagName,
                '<table><tr data-index="0" tabindex="0"><td>a</td></tr></table>'
            );
            const { root, events, waitForChanges } = await renderRecordingTable(
                {
                    data,
                    columns: [
                        { field: 'name', title: 'Name' },
                        {
                            field: 'age',
                            title: 'Age',
                            component: { name: tagName },
                        },
                    ],
                }
            );
            const rowInside = found(
                getRow(root, 1).querySelector<HTMLElement>(`${tagName} tr`),
                'row of the table inside'
            );

            const event = press(rowInside, 'Enter');
            await waitForChanges();

            expect(event.defaultPrevented).toBe(false);
            expect(events).toEqual([]);
        });

        it('activates a row on a click inside a table that a cell draws inside itself', async () => {
            const tagName = 'test-cell-with-a-table';
            defineElementThatDraws(
                tagName,
                '<table><tr><td>a</td><td>b</td></tr></table>'
            );
            const { root, events, waitForChanges } = await renderRecordingTable(
                {
                    data,
                    columns: [
                        { field: 'name', title: 'Name' },
                        {
                            field: 'age',
                            title: 'Age',
                            component: { name: tagName },
                        },
                    ],
                }
            );

            click(
                found(
                    getRow(root, 0).querySelector(`${tagName} td`),
                    'cell of the table inside'
                )
            );
            await waitForChanges();

            expect(events).toEqual(['activate: 1']);
        });

        it('activates the focused row with Enter, and with Space', async () => {
            const { root, events, waitForChanges } = await renderRecordingTable(
                { data, columns }
            );
            const getFocusedRow = () =>
                getRows(root).indexOf(
                    getTable(root).shadowRoot.activeElement as HTMLElement
                );
            for (let tabs = 0; tabs < 10 && getFocusedRow() === -1; tabs++) {
                await userEvent.tab();
            }

            expect(getFocusedRow()).toBe(0);

            await userEvent.keyboard('{Enter}');
            await waitForChanges();
            await userEvent.keyboard('{ArrowDown}');
            expect(getFocusedRow()).toBe(1);
            await userEvent.keyboard(' ');
            await waitForChanges();

            expect(events).toEqual(['activate: 1', 'activate: 2']);
        });

        it('activates the right row with Enter on a later page', async () => {
            const { root, events, waitForChanges } = await renderRecordingTable(
                { data, columns, pageSize: 2 }
            );
            clickPage(root, 2);
            await waitForChanges();
            events.length = 0;

            getRow(root, 1).focus();
            press(getRow(root, 1), 'Enter');
            await waitForChanges();

            expect(events).toEqual(['activate: 4']);
        });

        it('activates the right row with Enter after sorting', async () => {
            const { root, events, waitForChanges } = await renderRecordingTable(
                { data, columns }
            );
            clickHeader(root, 0);
            await waitForChanges();
            events.length = 0;

            getRow(root, 0).focus();
            press(getRow(root, 0), 'Enter');
            await waitForChanges();

            expect(events).toEqual(['activate: 5']);
        });

        it('activates a row once while Space is held down', async () => {
            const { root, events, waitForChanges } = await renderRecordingTable(
                { data, columns }
            );
            getRow(root, 0).focus();
            press(getRow(root, 0), ' ');
            await waitForChanges();

            const repeated = press(getRow(root, 0), ' ', { repeat: true });
            await waitForChanges();

            expect(events).toEqual(['activate: 1']);
            expect(repeated.defaultPrevented).toBe(true);
        });
    });

    describe('moving around with the keyboard', () => {
        const getFocused = (root: HTMLElement): HTMLElement => {
            let element = document.activeElement as HTMLElement;
            while (element?.shadowRoot?.activeElement) {
                element = element.shadowRoot.activeElement as HTMLElement;
            }

            return element === document.body ? root : element;
        };
        const describeFocus = (root: HTMLElement) => {
            const rows = getRows(root);
            const focused = getFocused(root);
            const row = rows.indexOf(focused);
            if (row !== -1) {
                return `row ${row}`;
            }

            let element = focused;
            while (element && !element.matches('th, td')) {
                element =
                    element.parentElement ??
                    ((element.getRootNode() as ShadowRoot).host as HTMLElement);
            }

            if (!element) {
                return 'outside the table';
            }

            const rowElement = element.parentElement;
            const place =
                rowElement.parentElement.localName === 'thead'
                    ? 'header'
                    : `row ${rows.indexOf(rowElement)}`;
            const column =
                element.dataset.column === 'select'
                    ? 'select'
                    : JSON.parse(element.dataset.column)[0];
            const control = focused === element ? '' : `, ${focused.localName}`;

            return `${place}, ${column}${control}`;
        };
        const tabInto = async (root: HTMLElement) => {
            const before = document.createElement('button');
            root.before(before);
            const after = document.createElement('button');
            root.after(after);
            before.focus();
            await userEvent.tab();
            onTestFinished(() => {
                before.remove();
                after.remove();
            });
        };
        const pressKeys = async (
            waitForChanges: () => Promise<void>,
            keys: string
        ) => {
            await userEvent.keyboard(keys);
            await waitForChanges();
        };
        const linkTag = 'test-cell-with-a-link';
        const controlsTag = 'test-cell-with-two-controls';
        const defineShadowElement = (tagName: string, html: string) => {
            if (customElements.get(tagName)) {
                return;
            }

            customElements.define(
                tagName,
                class extends HTMLElement {
                    public constructor() {
                        super();
                        this.attachShadow({ mode: 'open' }).innerHTML = html;
                    }
                }
            );
        };
        const getColumnsWithControls = (): Column[] => {
            defineShadowElement(linkTag, '<a href="#link">link</a>');
            defineShadowElement(
                controlsTag,
                '<a href="#first">first</a> <button>second</button>'
            );

            return [
                { field: 'name', title: 'Name' },
                { field: 'age', title: 'Link', component: { name: linkTag } },
                {
                    field: 'id',
                    title: 'Controls',
                    component: { name: controlsTag },
                },
            ];
        };

        it('tells screen readers that it is a grid, and which rows are selected', async () => {
            const { root } = await renderTable({
                data,
                columns,
                selectable: true,
                selection: [data[1]],
            });
            const table = getTable(root).shadowRoot.querySelector('table');

            expect(table.getAttribute('role')).toBe('grid');
            expect(table.getAttribute('aria-multiselectable')).toBe('true');
            expect(
                getRows(root).map((row) => row.getAttribute('aria-selected'))
            ).toEqual(['false', 'true', 'false', 'false', 'false']);
        });

        it('is one stop in the tab order, with controls in headers and cells', async () => {
            const { root } = await renderTable({
                data,
                columns: getColumnsWithControls(),
                selectable: true,
            });

            await tabInto(root);
            expect(describeFocus(root)).toBe('row 0');

            await userEvent.tab();
            expect(describeFocus(root)).toBe('outside the table');
        });

        it('goes from a row into its cells with the arrow keys, and back', async () => {
            const { root, waitForChanges } = await renderTable({
                data,
                columns,
            });
            await tabInto(root);

            await pressKeys(waitForChanges, '{ArrowRight}');
            expect(describeFocus(root)).toBe('row 0, name');
            await pressKeys(waitForChanges, '{ArrowRight}{ArrowRight}');
            expect(describeFocus(root)).toBe('row 0, age');
            await pressKeys(waitForChanges, '{ArrowDown}');
            expect(describeFocus(root)).toBe('row 1, age');
            await pressKeys(waitForChanges, '{ArrowLeft}{ArrowLeft}');
            expect(describeFocus(root)).toBe('row 1');
        });

        it('goes to the header cells from the first row, where a single control gets the focus', async () => {
            const { root, waitForChanges } = await renderTable({
                data,
                columns,
            });
            await tabInto(root);

            await pressKeys(waitForChanges, '{ArrowUp}');
            expect(describeFocus(root)).toBe('header, name, button');
            await pressKeys(waitForChanges, '{ArrowRight}');
            expect(describeFocus(root)).toBe('header, age, button');
            await pressKeys(waitForChanges, '{ArrowDown}');
            expect(describeFocus(root)).toBe('row 0, age');
        });

        it('comes back to the same cell with Tab', async () => {
            const { root, waitForChanges } = await renderTable({
                data,
                columns,
            });
            await tabInto(root);
            await pressKeys(
                waitForChanges,
                '{ArrowDown}{ArrowRight}{ArrowRight}'
            );

            await userEvent.tab();
            await userEvent.tab({ shift: true });

            expect(describeFocus(root)).toBe('row 1, age');
        });

        it('jumps with Home and End, between rows on a row and between cells in one', async () => {
            const { root, waitForChanges } = await renderTable({
                data,
                columns,
            });
            await tabInto(root);

            await pressKeys(waitForChanges, '{End}');
            expect(describeFocus(root)).toBe('row 4');
            await pressKeys(waitForChanges, '{Home}{ArrowRight}{End}');
            expect(describeFocus(root)).toBe('row 0, age');
            await pressKeys(waitForChanges, '{Control>}{End}{/Control}');
            expect(describeFocus(root)).toBe('row 4, age');
            await pressKeys(waitForChanges, '{Home}');
            expect(describeFocus(root)).toBe('row 4, name');
        });

        it('moves one screenful of rows with Page Down, without changing page', async () => {
            const manyRows = Array.from({ length: 40 }, (_, index) => ({
                id: index,
                name: `Name ${index}`,
            }));
            const { root, events, waitForChanges } = await renderRecordingTable(
                { data: manyRows, columns, pageSize: 30 }
            );
            await tabInto(root);
            events.length = 0;

            await pressKeys(waitForChanges, '{PageDown}');
            const first = getRows(root).indexOf(getFocused(root));
            await pressKeys(
                waitForChanges,
                '{PageDown}{PageDown}{PageDown}{PageDown}{PageDown}'
            );

            expect(first).toBeGreaterThan(1);
            expect(first).toBeLessThan(29);
            expect(describeFocus(root)).toBe('row 29');
            expect(events).toEqual([]);
        });

        it('opens the row with Enter or Space on a cell with only text', async () => {
            const { root, events, waitForChanges } = await renderRecordingTable(
                { data, columns }
            );
            await tabInto(root);

            await pressKeys(waitForChanges, '{ArrowRight}{Enter}');
            await pressKeys(waitForChanges, '{ArrowDown} ');

            expect(events).toEqual(['activate: 1', 'activate: 2']);
        });

        it('gives the focus to the only control of a cell, and keeps moving with the arrow keys', async () => {
            const { root, waitForChanges } = await renderTable({
                data,
                columns: getColumnsWithControls(),
            });
            await tabInto(root);

            await pressKeys(waitForChanges, '{ArrowRight}{ArrowRight}');
            expect(describeFocus(root)).toBe('row 0, age, a');
            await pressKeys(waitForChanges, '{ArrowDown}');
            expect(describeFocus(root)).toBe('row 1, age, a');

            await userEvent.tab();
            expect(describeFocus(root)).toBe('outside the table');
            await userEvent.tab({ shift: true });
            expect(describeFocus(root)).toBe('row 1, age, a');
        });

        it('goes into a cell with several controls with Enter, goes round them with Tab and leaves with Escape', async () => {
            const { root, events, waitForChanges } = await renderRecordingTable(
                { data, columns: getColumnsWithControls() }
            );
            await tabInto(root);
            await pressKeys(waitForChanges, '{ArrowRight}{End}');
            expect(describeFocus(root)).toBe('row 0, id');

            await pressKeys(waitForChanges, '{Enter}');
            expect(describeFocus(root)).toBe('row 0, id, a');
            await userEvent.tab();
            expect(describeFocus(root)).toBe('row 0, id, button');
            await userEvent.tab();
            expect(describeFocus(root)).toBe('row 0, id, a');
            await userEvent.tab({ shift: true });
            expect(describeFocus(root)).toBe('row 0, id, button');

            await pressKeys(waitForChanges, '{Escape}');
            expect(describeFocus(root)).toBe('row 0, id');
            expect(events).toEqual([]);
        });

        it('takes controls that a cell draws late out of the tab order', async () => {
            const tagName = 'test-cell-that-draws-late';
            if (!customElements.get(tagName)) {
                customElements.define(
                    tagName,
                    class extends HTMLElement {
                        public connectedCallback() {
                            setTimeout(() => {
                                this.innerHTML = '<a href="#late">late</a>';
                            }, 50);
                        }
                    }
                );
            }

            const { root } = await renderTable({
                data,
                columns: [{ field: 'name', component: { name: tagName } }],
            });
            await vi.waitFor(() => {
                expect(getRow(root, 4).querySelector('a')).not.toBeNull();
            });
            await nextTask();
            await tabInto(root);

            await userEvent.tab();

            expect(describeFocus(root)).toBe('outside the table');
        });

        it('focuses the row on a click beside the controls of a component', async () => {
            const tagName = 'test-cell-with-text-in-a-shadow';
            defineShadowElement(tagName, '<span>text</span>');
            const { root } = await renderTable({
                data,
                columns: [{ field: 'name', component: { name: tagName } }],
            });

            await userEvent.click(getRow(root, 1).querySelector(tagName));

            expect(describeFocus(root)).toBe('row 1');
        });

        it('does not stop on something in a cell that only shows a value, also after a click on it', async () => {
            const tagName = 'test-cell-with-a-meter';
            defineShadowElement(
                tagName,
                '<div role="meter" tabindex="0">60 %</div>'
            );
            const { root, events, waitForChanges } = await renderRecordingTable(
                {
                    data,
                    columns: [{ field: 'name', component: { name: tagName } }],
                }
            );
            await tabInto(root);

            await pressKeys(waitForChanges, '{ArrowRight}');
            expect(describeFocus(root)).toBe('row 0, name');
            await pressKeys(waitForChanges, '{Enter}');
            expect(events).toEqual(['activate: 1']);

            await userEvent.click(
                getRow(root, 1)
                    .querySelector(tagName)
                    .shadowRoot.querySelector('div')
            );
            await waitForChanges();
            expect(describeFocus(root)).toBe('row 1');
        });

        it('ticks the row with Shift+Space from a row, a cell and its checkbox', async () => {
            const { root, events, waitForChanges } = await renderRecordingTable(
                { data, columns, selectable: true }
            );
            await tabInto(root);

            await pressKeys(waitForChanges, '{Shift>} {/Shift}');
            await pressKeys(waitForChanges, '{ArrowDown}{ArrowRight}');
            expect(describeFocus(root)).toBe('row 1, select, input');
            await pressKeys(waitForChanges, '{Shift>} {/Shift}');
            await pressKeys(waitForChanges, '{ArrowRight}');
            await pressKeys(waitForChanges, '{Shift>} {/Shift}');

            expect(events).toEqual(['select: 1', 'select: 1, 2', 'select: 1']);
        });

        it('ticks the row with Space on its checkbox', async () => {
            const { root, events, waitForChanges } = await renderRecordingTable(
                { data, columns, selectable: true }
            );
            await tabInto(root);

            await pressKeys(waitForChanges, '{ArrowRight} ');

            expect(events).toEqual(['select: 1']);
        });

        it('keeps the focus on a checkbox that gets it from outside the arrow keys', async () => {
            const { root, waitForChanges } = await renderTable({
                data,
                columns,
                selectable: true,
            });

            getRowCheckbox(root, 1).shadowRoot.querySelector('input').focus();
            await waitForChanges();
            expect(describeFocus(root)).toBe('row 1, select, input');

            await pressKeys(waitForChanges, '{ArrowDown}');
            expect(describeFocus(root)).toBe('row 2, select, input');
        });

        it('shows in full only the checkbox of the row that has the focus', async () => {
            const tagName = 'test-cell-with-a-link-in-a-shadow';
            defineShadowElement(tagName, '<a href="#name">name</a>');
            const { root, waitForChanges } = await renderTable({
                data,
                columns: [
                    columns[1],
                    { ...columns[0], component: { name: tagName } },
                ],
                selectable: true,
            });
            const expectFullOnlyInRow = (rowIndex: number) =>
                vi.waitFor(() =>
                    expect(
                        getRows(root).map(
                            (_, index) =>
                                getComputedStyle(getRowCheckbox(root, index))
                                    .opacity
                        )
                    ).toEqual(
                        data.map((_, index) =>
                            index === rowIndex ? '1' : '0.3'
                        )
                    )
                );
            await tabInto(root);
            await userEvent.hover(root.previousElementSibling);

            expect(describeFocus(root)).toBe('row 0');
            await expectFullOnlyInRow(0);

            await pressKeys(waitForChanges, '{ArrowDown}{ArrowRight}');
            expect(describeFocus(root)).toBe('row 1, select, input');
            await expectFullOnlyInRow(1);

            await pressKeys(waitForChanges, '{ArrowDown}{ArrowRight}');
            expect(describeFocus(root)).toBe('row 2, age');
            await expectFullOnlyInRow(2);

            await pressKeys(waitForChanges, '{ArrowDown}{ArrowRight}');
            expect(describeFocus(root)).toBe('row 3, name, a');
            await expectFullOnlyInRow(3);

            await userEvent.tab();
            expect(describeFocus(root)).toBe('outside the table');
            await expectFullOnlyInRow(-1);
        });

        it('ticks the row once when Shift is released before Space on a checkbox', async () => {
            const { root, events, waitForChanges } = await renderRecordingTable(
                { data, columns, selectable: true }
            );
            await tabInto(root);
            await pressKeys(waitForChanges, '{ArrowRight}');

            await pressKeys(waitForChanges, '{Shift>}{ >}{/Shift}{/ }');

            expect(events).toEqual(['select: 1']);
        });

        it('moves on from the row after its checkbox is clicked', async () => {
            const { root, events, waitForChanges } = await renderRecordingTable(
                { data, columns, selectable: true }
            );

            await userEvent.click(getRowCheckbox(root, 1));
            await waitForChanges();
            expect(describeFocus(root)).toBe('row 1');
            await pressKeys(waitForChanges, '{ArrowDown}');

            expect(describeFocus(root)).toBe('row 2');
            expect(events).toEqual(['select: 2']);
        });

        it('leaves Escape to a popup that is open in the cell, then goes back to the cell', async () => {
            const tagName = 'test-cell-with-a-popup';
            if (!customElements.get(tagName)) {
                customElements.define(
                    tagName,
                    class extends HTMLElement {
                        public connectedCallback() {
                            this.attachShadow({ mode: 'open' }).innerHTML =
                                '<button aria-haspopup="true" aria-expanded="true">filter</button> <a href="#second">second</a>';
                            const trigger =
                                this.shadowRoot.querySelector('button');
                            document.addEventListener('keydown', (event) => {
                                if (event.key === 'Escape') {
                                    trigger.setAttribute(
                                        'aria-expanded',
                                        'false'
                                    );
                                }
                            });
                        }
                    }
                );
            }

            const { root, waitForChanges } = await renderTable({
                data,
                columns: [{ field: 'name', component: { name: tagName } }],
            });
            await tabInto(root);
            await pressKeys(waitForChanges, '{ArrowRight}{Enter}');

            await pressKeys(waitForChanges, '{Escape}');
            expect(describeFocus(root)).toBe('row 0, name, button');
            await pressKeys(waitForChanges, '{Escape}');
            expect(describeFocus(root)).toBe('row 0, name');
        });

        it('reaches and presses the buttons of Lime Elements in a cell', async () => {
            const { root, waitForChanges } = await renderTable({
                data,
                columns: [
                    { field: 'name' },
                    {
                        field: 'age',
                        component: {
                            name: 'limel-icon-button',
                            props: { icon: 'star', label: 'Star' },
                        },
                    },
                    {
                        field: 'id',
                        component: {
                            name: 'limel-navigation-button',
                            props: { type: 'close', label: 'Close' },
                        },
                    },
                ],
            });
            await tabInto(root);
            const onClick = vi.fn();
            getTable(root)
                .shadowRoot.querySelector('limel-icon-button')
                .addEventListener('click', onClick);

            await pressKeys(
                waitForChanges,
                '{ArrowRight}{ArrowRight}{ArrowRight}'
            );
            expect(describeFocus(root)).toBe('row 0, id, button');
            await pressKeys(waitForChanges, '{ArrowLeft}');
            expect(describeFocus(root)).toBe('row 0, age, button');
            await pressKeys(waitForChanges, '{Enter}');

            expect(onClick).toHaveBeenCalledTimes(1);
        });

        it('keeps the arrow keys in a text field, which Enter goes into', async () => {
            const tagName = 'test-cell-with-a-field';
            defineShadowElement(tagName, '<input value="text">');
            const { root, waitForChanges } = await renderTable({
                data,
                columns: [{ field: 'name', component: { name: tagName } }],
            });
            await tabInto(root);

            await pressKeys(waitForChanges, '{ArrowRight}');
            expect(describeFocus(root)).toBe('row 0, name');
            await pressKeys(waitForChanges, '{Enter}{ArrowDown}{ArrowLeft}');
            expect(describeFocus(root)).toBe('row 0, name, input');
            await pressKeys(waitForChanges, '{Escape}');
            expect(describeFocus(root)).toBe('row 0, name');
        });

        it('leaves a cell with Escape also when something in it is expanded', async () => {
            const tagName = 'test-cell-with-an-open-section';
            defineShadowElement(
                tagName,
                '<button aria-expanded="true">section</button> <a href="#more">more</a>'
            );
            const { root, waitForChanges } = await renderTable({
                data,
                columns: [{ field: 'name', component: { name: tagName } }],
            });
            await tabInto(root);
            await pressKeys(waitForChanges, '{ArrowRight}{Enter}');

            await pressKeys(waitForChanges, '{Escape}');
            expect(describeFocus(root)).toBe('row 0, name');
        });

        it('leaves a field inside a host that passes the focus on with Escape', async () => {
            const tagName = 'test-cell-that-delegates-focus';
            if (!customElements.get(tagName)) {
                customElements.define(
                    tagName,
                    class extends HTMLElement {
                        public constructor() {
                            super();
                            this.attachShadow({
                                mode: 'open',
                                delegatesFocus: true,
                            }).innerHTML = '<input value="text">';
                        }

                        public connectedCallback() {
                            this.setAttribute('tabindex', '0');
                        }
                    }
                );
            }

            const { root, waitForChanges } = await renderTable({
                data,
                columns: [{ field: 'name', component: { name: tagName } }],
            });
            await tabInto(root);
            await pressKeys(waitForChanges, '{ArrowRight}{Enter}');
            expect(describeFocus(root)).toBe('row 0, name, input');

            await pressKeys(waitForChanges, '{Escape}');
            expect(describeFocus(root)).toBe('row 0, name');
        });

        it('treats a cell whose only control is hidden as a cell without one', async () => {
            const tagName = 'test-cell-with-a-hidden-button';
            defineShadowElement(
                tagName,
                '<button style="visibility: hidden">hidden</button>'
            );
            const { root, waitForChanges } = await renderTable({
                data,
                columns: [{ field: 'name', component: { name: tagName } }],
            });
            await tabInto(root);

            await pressKeys(waitForChanges, '{ArrowRight}');

            expect(describeFocus(root)).toBe('row 0, name');
        });

        it('leaves Escape and Tab to a dialog that a cell component opens', async () => {
            const tagName = 'test-cell-with-a-dialog';
            defineShadowElement(
                tagName,
                '<button>delete</button><limel-dialog><button slot="button">cancel</button><button slot="button">confirm</button></limel-dialog>'
            );
            const { root, waitForChanges } = await renderTable({
                data,
                columns: [{ field: 'name', component: { name: tagName } }],
            });
            await tabInto(root);
            await pressKeys(waitForChanges, '{ArrowRight}');
            const cellContent =
                getTable(root).shadowRoot.querySelector(tagName);
            const dialog = cellContent.shadowRoot.querySelector('limel-dialog');
            const [cancel] = dialog.querySelectorAll('button');
            const onClose = vi.fn();
            dialog.addEventListener('close', onClose);

            dialog.open = true;
            // The dialog takes the focus when it has opened
            await vi.waitFor(() =>
                expect(cellContent.shadowRoot.activeElement).toBe(dialog)
            );
            cancel.focus();
            await pressKeys(waitForChanges, '{Tab}');
            expect(cellContent.shadowRoot.activeElement?.textContent).toBe(
                'confirm'
            );
            await pressKeys(waitForChanges, '{Escape}');

            await vi.waitFor(() => expect(onClose).toHaveBeenCalled());
        });

        it('keeps Tab inside a dialog that opens in a cell with several controls', async () => {
            const tagName = 'test-cell-with-buttons-and-a-dialog';
            defineShadowElement(
                tagName,
                '<button>edit</button><button>delete</button><limel-dialog><button slot="button">cancel</button><button slot="button">confirm</button></limel-dialog>'
            );
            const { root, waitForChanges } = await renderTable({
                data,
                columns: [{ field: 'name', component: { name: tagName } }],
            });
            await tabInto(root);
            await pressKeys(waitForChanges, '{ArrowRight}{Enter}');
            const cellContent =
                getTable(root).shadowRoot.querySelector(tagName);
            const dialog = cellContent.shadowRoot.querySelector('limel-dialog');
            const [cancel] = dialog.querySelectorAll('button');

            dialog.open = true;
            await vi.waitFor(() =>
                expect(cellContent.shadowRoot.activeElement).toBe(dialog)
            );
            cancel.focus();
            await pressKeys(waitForChanges, '{Tab}');

            expect(cellContent.shadowRoot.activeElement?.textContent).toBe(
                'confirm'
            );
        });

        it('keeps Tab inside a dialog that a cell component without a shadow root opens', async () => {
            const tagName = 'test-cell-with-a-light-dom-dialog';
            if (!customElements.get(tagName)) {
                customElements.define(
                    tagName,
                    class extends HTMLElement {
                        public connectedCallback() {
                            this.innerHTML =
                                '<div><dialog><button>cancel</button><button>confirm</button></dialog></div>';
                        }
                    }
                );
            }

            const { root, waitForChanges } = await renderTable({
                data,
                columns: [{ field: 'name', component: { name: tagName } }],
            });
            await tabInto(root);
            const dialog = getTable(root).shadowRoot.querySelector('dialog');

            dialog.showModal();
            await waitForChanges();
            await pressKeys(waitForChanges, '{Tab}');

            const focused = getTable(root).shadowRoot.activeElement;
            expect(focused.textContent).toBe('confirm');
        });

        it('keeps a stop when the component with it redraws while the focus is elsewhere', async () => {
            const tagName = 'test-cell-with-a-link-that-goes';
            defineShadowElement(tagName, '<a href="#link">link</a>');
            const { root, waitForChanges } = await renderTable({
                data,
                columns: [{ field: 'name', component: { name: tagName } }],
            });
            await tabInto(root);
            await pressKeys(waitForChanges, '{ArrowRight}{Tab}');
            const cellContent =
                getTable(root).shadowRoot.querySelector(tagName);

            cellContent.shadowRoot.innerHTML = 'text';
            await waitForChanges();
            await pressKeys(waitForChanges, '{Shift>}{Tab}{/Shift}');

            expect(describeFocus(root)).toBe('row 0, name');
        });

        it('falls back to the row when the columns are removed', async () => {
            const { root, waitForChanges } = await renderTable({
                data,
                columns,
            });
            await tabInto(root);
            await pressKeys(waitForChanges, '{ArrowRight}');

            (root as HTMLLimelTableElement).columns = [];
            await waitForChanges();

            expect(getRow(root, 0).getAttribute('tabindex')).toBe('0');
        });

        it('adds no stop when a disabled button in a cell is enabled', async () => {
            const tagName = 'test-cell-with-a-disabled-button';
            if (!customElements.get(tagName)) {
                customElements.define(
                    tagName,
                    class extends HTMLElement {
                        public connectedCallback() {
                            this.innerHTML = '<button disabled>later</button>';
                        }
                    }
                );
            }

            const { root } = await renderTable({
                data,
                columns: [{ field: 'name', component: { name: tagName } }],
            });
            const button = getTable(
                root
            ).shadowRoot.querySelector<HTMLButtonElement>(`${tagName} button`);

            button.disabled = false;

            expect(button.getAttribute('tabindex')).toBe('-1');
        });

        it('does not stop on a link chip that cannot be used', async () => {
            const { root, events, waitForChanges } = await renderRecordingTable(
                {
                    data,
                    columns: [
                        {
                            field: 'name',
                            component: {
                                name: 'limel-chip',
                                props: {
                                    text: 'Chip',
                                    readonly: true,
                                    link: { href: '#chip' },
                                },
                            },
                        },
                    ],
                }
            );
            await tabInto(root);

            await pressKeys(waitForChanges, '{ArrowRight}');
            expect(describeFocus(root)).toBe('row 0, name');
            await pressKeys(waitForChanges, '{Enter}');

            expect(events).toContain('activate: 1');
        });

        it('lets a plain Space tick a checkbox after a release it never saw', async () => {
            const { root, events, waitForChanges } = await renderRecordingTable(
                { data, columns, selectable: true }
            );
            await tabInto(root);
            // The keyup goes elsewhere when the focus leaves while held down
            getRow(root, 0).dispatchEvent(
                new KeyboardEvent('keydown', {
                    key: ' ',
                    shiftKey: true,
                    bubbles: true,
                    cancelable: true,
                })
            );
            await waitForChanges();

            await pressKeys(waitForChanges, '{ArrowRight} ');

            expect(events).toEqual(['select: 1', 'select: ']);
        });

        it('keeps a tabindex that is set on a control while it is out of the tab order', async () => {
            const tagName = 'test-cell-with-two-plain-links';
            defineShadowElement(
                tagName,
                '<a href="#a">first</a> <a href="#b">second</a>'
            );
            const { root, waitForChanges } = await renderTable({
                data,
                columns: [{ field: 'name', component: { name: tagName } }],
            });
            const host = getTable(root).shadowRoot.querySelector(tagName);
            host.setAttribute('tabindex', '5');
            await tabInto(root);

            await pressKeys(waitForChanges, '{ArrowRight}{Enter}');

            expect(host.getAttribute('tabindex')).toBe('5');
        });

        it('moves a screen of rows with Page Down and Page Up', async () => {
            const { root, waitForChanges } = await renderTable({
                data: Array.from({ length: 30 }, (_, index) => ({
                    id: index,
                    name: `Name ${index}`,
                })),
                columns: [{ field: 'name' }],
                style: { height: '200px' },
            });
            await tabInto(root);

            await pressKeys(waitForChanges, '{PageDown}');
            const row = getRows(root).indexOf(
                document.activeElement.shadowRoot.activeElement as HTMLElement
            );
            expect(describeFocus(root)).not.toBe('row 0');
            expect(describeFocus(root)).not.toBe('row 29');
            await pressKeys(waitForChanges, '{PageUp}');

            expect(describeFocus(root)).toBe('row 0');
            expect(row).not.toBe(0);
        });

        it('leaves the drag handle of movable rows out of the arrow keys', async () => {
            const { root, waitForChanges } = await renderTable({
                data,
                columns,
                movableRows: true,
            });
            await tabInto(root);

            await pressKeys(waitForChanges, '{ArrowRight}');
            expect(describeFocus(root)).toBe('row 0, name');
            await pressKeys(waitForChanges, '{ArrowLeft}');
            expect(describeFocus(root)).toBe('row 0');
        });

        it('notices the focus also when a cell component stops the event', async () => {
            const tagName = 'test-cell-that-stops-focusin';
            if (!customElements.get(tagName)) {
                customElements.define(
                    tagName,
                    class extends HTMLElement {
                        public constructor() {
                            super();
                            this.attachShadow({ mode: 'open' }).innerHTML =
                                '<a href="#link">link</a>';
                            this.addEventListener('focusin', (event) =>
                                event.stopPropagation()
                            );
                        }
                    }
                );
            }

            const { root, waitForChanges } = await renderTable({
                data,
                columns: [{ field: 'name', component: { name: tagName } }],
            });
            await tabInto(root);
            const second =
                getTable(root).shadowRoot.querySelectorAll(tagName)[1];

            second.shadowRoot.querySelector('a').focus();
            await waitForChanges();

            // The stop has left the first row
            expect(getRow(root, 0).getAttribute('tabindex')).toBe('-1');
        });

        it('starts a new range after a row is ticked with a click', async () => {
            const { root, events, waitForChanges } = await renderRecordingTable(
                { data, columns, selectable: true }
            );
            await tabInto(root);
            await pressKeys(waitForChanges, '{Shift>}{ArrowDown}{/Shift}');
            const rows = getRows(root);
            rows[0].querySelector<HTMLElement>('td.select').click();
            await waitForChanges();
            rows[1].focus();

            await pressKeys(waitForChanges, '{Shift>}{ArrowDown}{/Shift}');

            // Going on with the old range would tick the first row again
            expect(events.at(-1)).toBe('select: 2, 3');
        });

        it('opens the row with Enter also when Control or Command is held', async () => {
            const { root, events, waitForChanges } = await renderRecordingTable(
                { data, columns }
            );
            await tabInto(root);

            await pressKeys(waitForChanges, '{Control>}{Enter}{/Control}');

            expect(events).toContain('activate: 1');
        });

        it('starts a new range after the selection is changed from outside', async () => {
            const { root, events, waitForChanges } = await renderRecordingTable(
                { data, columns, selectable: true }
            );
            await tabInto(root);
            await pressKeys(waitForChanges, '{Shift>}{ArrowDown}{/Shift}');
            (root as HTMLLimelTableElement).selection = [];
            await waitForChanges();

            await pressKeys(waitForChanges, '{Shift>}{ArrowDown}{/Shift}');

            expect(events.at(-1)).toBe('select: 2, 3');
        });

        it('ticks a range with Shift and the arrow keys, which shrinks when turning back', async () => {
            const { root, events, waitForChanges } = await renderRecordingTable(
                { data, columns, selectable: true }
            );
            await tabInto(root);
            await pressKeys(waitForChanges, '{ArrowDown}');

            await pressKeys(
                waitForChanges,
                '{Shift>}{ArrowDown}{ArrowDown}{ArrowUp}{ArrowUp}{ArrowUp}{/Shift}'
            );

            expect(events).toEqual([
                'select: 2, 3',
                'select: 2, 3, 4',
                'select: 2, 3',
                'select: 2',
                'select: 1, 2',
            ]);
        });

        it('keeps the focus on the same cell when the rows come in another order', async () => {
            const { root, waitForChanges, setProps } = await renderTable({
                data,
                columns,
            });
            await tabInto(root);
            await pressKeys(waitForChanges, '{ArrowRight}{ArrowRight}');

            setProps({ data: [...data].reverse() });
            await waitForChanges();

            expect(describeFocus(root)).toBe('row 4, age');
        });

        it('keeps the focus at the same place when its row is removed', async () => {
            const { root, waitForChanges, setProps } = await renderTable({
                data,
                columns,
            });
            await tabInto(root);
            await pressKeys(
                waitForChanges,
                '{ArrowDown}{ArrowDown}{ArrowRight}'
            );

            setProps({ data: data.filter((row) => row.id !== 3) });
            await waitForChanges();

            expect(describeFocus(root)).toBe('row 2, name');
        });

        it('has the header in the tab order when there are no rows', async () => {
            const { root } = await renderTable({ data: [], columns });

            await tabInto(root);

            expect(describeFocus(root)).toBe('header, name, button');
        });

        it('leaves arrow keys with Alt, Control or Command to the browser', async () => {
            const { root } = await renderTable({ data, columns });
            getRow(root, 0).focus();

            for (const modifier of ['altKey', 'ctrlKey', 'metaKey']) {
                const event = new KeyboardEvent('keydown', {
                    key: 'ArrowDown',
                    bubbles: true,
                    cancelable: true,
                    [modifier]: true,
                });
                getRow(root, 0).dispatchEvent(event);

                expect(event.defaultPrevented).toBe(false);
            }
        });
    });

    describe('aggregates', () => {
        it('shows the values given as `aggregates`', async () => {
            const { root } = await renderTable({
                data,
                columns,
                aggregates: [{ field: 'age', value: 191 }],
            });

            expect(getAggregates(root)).toEqual(['', '191']);
            expect(root.classList.contains('has-aggregation')).toBe(true);
        });

        it('formats the values given as `aggregates` with the formatter of the column', async () => {
            const { root } = await renderTable({
                data,
                columns: [
                    columns[0],
                    {
                        ...columns[1],
                        formatter: (value: number) => `${value} years`,
                    },
                ],
                aggregates: [{ field: 'age', value: 191 }],
            });

            expect(getAggregates(root)).toEqual(['', '191 years']);
        });

        it('leaves the column object of a field that has a value in `aggregates` as it is', async () => {
            await renderTable({
                data,
                columns,
                aggregates: [{ field: 'age', value: 191 }],
            });

            expect(columns[1].aggregator).toBeUndefined();
            expect(columns[0].aggregator).toBeUndefined();
        });

        it('shows a new value when `aggregates` changes', async () => {
            const { root, setProps, waitForChanges } = await renderTable({
                data,
                columns,
                aggregates: [{ field: 'age', value: 191 }],
            });

            setProps({ aggregates: [{ field: 'age', value: 200 }] });
            await waitForChanges();

            expect(getAggregates(root)).toEqual(['', '200']);
        });

        it('adds the row when `aggregates` arrives later', async () => {
            const { root, setProps, waitForChanges } = await renderTable({
                data,
                columns,
            });

            setProps({ aggregates: [{ field: 'age', value: 191 }] });
            await waitForChanges();

            expect(root.classList.contains('has-aggregation')).toBe(true);
            expect(getAggregates(root)).toEqual(['', '191']);
        });

        it('shows no totals row without an aggregating column', async () => {
            const { root } = await renderTable({
                data,
                columns,
                aggregates: null,
            });

            expect(getRows(root)).toHaveLength(5);
            expect(getAggregates(root)).toEqual([]);
            expect(root.classList.contains('has-aggregation')).toBe(false);
        });

        describe('built-in aggregators', () => {
            const aggregate = async (aggregator: string, values: unknown[]) => {
                const { root } = await renderTable({
                    data: values.map((value, index) => ({
                        id: index + 1,
                        value: value,
                    })),
                    columns: [
                        {
                            field: 'value',
                            title: 'Value',
                            aggregator: aggregator,
                        },
                    ],
                });

                return getAggregates(root)[0];
            };
            const numbers = [30, 4, 120, 30, 7];
            const mixed = [10, null, 0, '', 5, 'n/a'];

            it('sums the values', async () => {
                expect(await aggregate('sum', numbers)).toBe('191');
                expect(await aggregate('sum', mixed)).toBe('15');
            });

            it('averages the numbers, leaving out empty cells and text, with at most two decimals', async () => {
                expect(await aggregate('avg', numbers)).toBe('38.2');
                expect(await aggregate('avg', [10, null, 0, '', 5])).toBe('5');
                expect(await aggregate('avg', mixed)).toBe('5');
                expect(await aggregate('avg', [1, 1, 2])).toBe('1.33');
            });

            it('finds the smallest value, leaving out empty cells', async () => {
                expect(await aggregate('min', numbers)).toBe('4');
                expect(await aggregate('min', [10, null, 5])).toBe('5');
            });

            it('finds the largest value, leaving out empty cells', async () => {
                expect(await aggregate('max', numbers)).toBe('120');
                expect(await aggregate('max', [-10, null, -5])).toBe('-5');
            });

            it('counts the values, leaving out empty cells', async () => {
                expect(await aggregate('count', numbers)).toBe('5');
                expect(await aggregate('count', [...mixed, false])).toBe('5');
            });

            it('works out the aggregates over all rows, not only the page it shows', async () => {
                const { root } = await renderTable({
                    data,
                    columns: [{ ...columns[1], aggregator: 'sum' }],
                    pageSize: 2,
                });

                expect(getAggregates(root)).toEqual(['191']);
            });
        });

        describe('a built-in aggregator in a column with a formatter', () => {
            const withFormatter = (
                aggregator: string,
                formatter: (value: number) => string
            ) => [
                columns[0],
                { ...columns[1], aggregator: aggregator, formatter: formatter },
            ];
            const addYears = (value: number) => `${value} years`;

            it('shows the total with the formatter of the column, in the strip and in the row that is read with the columns', async () => {
                const { root } = await renderTable({
                    data,
                    columns: withFormatter('sum', addYears),
                });

                expect(getAggregates(root)).toEqual(['', '191 years']);
                expect(getAggregatesReadWithTheirColumns(root)).toEqual([
                    '',
                    '191 years',
                ]);
            });

            it('formats an average, a minimum and a maximum, and not a count', async () => {
                const totals: Record<string, string> = {};
                for (const aggregator of ['avg', 'min', 'max', 'count']) {
                    const { root } = await renderTable({
                        data,
                        columns: withFormatter(aggregator, addYears),
                    });
                    totals[aggregator] = getAggregates(root)[1];
                }

                expect(totals).toEqual({
                    avg: '38.2 years',
                    min: '4 years',
                    max: '120 years',
                    count: '5',
                });
            });

            it('makes the column wide enough for a formatted total that is wider than every value', async () => {
                const getWidth = (root: HTMLElement) =>
                    Math.round(
                        getHeader(root, 1).getBoundingClientRect().width
                    );
                const plain = await renderTable({
                    data,
                    columns: [columns[0], { ...columns[1], aggregator: 'sum' }],
                });
                const widthOfPlainTotal = getWidth(plain.root);

                const { root } = await renderTable({
                    data,
                    columns: withFormatter('sum', (value) =>
                        typeof value === 'number' && value > 190
                            ? `${value} years, for all of them together`
                            : String(value)
                    ),
                });
                const total = getAggregateCells(root)[1];

                expect(textOf(total)).toBe(
                    '191 years, for all of them together'
                );
                expect(getWidth(root)).toBeGreaterThan(widthOfPlainTotal);
                expect(total.scrollWidth).toBeLessThanOrEqual(
                    total.clientWidth
                );
            });

            it('shows the total without formatting, and warns once, when the formatter fails without a row', async () => {
                const warn = vi
                    .spyOn(console, 'warn')
                    .mockImplementation(() => {});
                const { root } = await renderTable({
                    data,
                    columns: withFormatter(
                        'sum',
                        ((value: number, row: { name: string }) =>
                            `${value}, ${row.name.length}`) as (
                            value: number
                        ) => string
                    ),
                });

                expect(getRows(root)).toHaveLength(5);
                expect(getAggregates(root)).toEqual(['', '191']);
                expect(warn).toHaveBeenCalledTimes(1);
                expect(warn.mock.calls[0][0]).toContain('"age"');
            });
        });

        it('calls an aggregator function with the column, the values and the rows', async () => {
            const aggregator = vi.fn().mockReturnValue(191);
            const column = { ...columns[1], aggregator: aggregator };
            const { root } = await renderTable({ data, columns: [column] });

            expect(getAggregates(root)).toEqual(['191']);
            const [calledColumn, values, rows] = aggregator.mock.calls.at(-1);
            expect(calledColumn).toEqual(column);
            expect(values).toEqual([30, 4, 120, 30, 7]);
            expect(rows).toEqual(data);
        });

        it('works out an aggregate again when the data changes', async () => {
            const aggregator = vi.fn().mockReturnValue(191);
            const { root, waitForChanges, setProps } = await renderTable({
                data,
                columns: [{ ...columns[1], aggregator: aggregator }],
            });
            aggregator.mockClear();

            setProps({ data: data.slice(1) });
            await waitForChanges();

            expect(aggregator).toHaveBeenCalled();
            expect(aggregator.mock.calls.at(-1)[1]).toEqual([4, 120, 30, 7]);
            expect(getAggregates(root)).toEqual(['191']);
        });

        it('marks the host with `has-aggregation` when a column has an aggregator', async () => {
            const { root } = await renderTable({
                data,
                columns: [{ ...columns[1], aggregator: () => 191 }],
            });

            expect(root.classList.contains('has-aggregation')).toBe(true);
        });

        it('works out an aggregate once, until the data changes', async () => {
            const aggregator = vi.fn().mockReturnValue(191);
            const { root, waitForChanges, setProps } = await renderTable({
                data,
                columns: [{ ...columns[1], aggregator: aggregator }],
            });

            clickCell(root, 1);
            await waitForChanges();
            expect(aggregator).toHaveBeenCalledTimes(1);

            setProps({ data: [...data] });
            await waitForChanges();
            expect(aggregator).toHaveBeenCalledTimes(2);
        });

        it('leaves the cell empty and warns once for an aggregator it does not know', async () => {
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
            const { root, waitForChanges, setProps } = await renderTable({
                data,
                columns: [{ ...columns[1], aggregator: 'median' }],
            });
            setProps({ data: [...data].reverse() });
            await waitForChanges();

            expect(getAggregates(root)).toEqual(['']);
            expect(warn).toHaveBeenCalledTimes(1);
            expect(warn.mock.calls[0][0]).toContain('"median"');
        });

        it('keeps a total under its column when the rows can be moved', async () => {
            const { root } = await renderTable({
                data,
                columns,
                movableRows: true,
                sortableColumns: false,
                aggregates: [{ field: 'age', value: 191 }],
            });
            const total = found(
                [...getTotalsStrip(root).children].find(
                    (cell) => textOf(cell) === '191'
                ),
                'the total'
            );

            expect(Math.round(total.getBoundingClientRect().left)).toBe(
                Math.round(getHeader(root, 1).getBoundingClientRect().left)
            );
        });

        it('leaves the cell empty and warns when an aggregate is an object', async () => {
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
            const { root } = await renderTable({
                data,
                columns: [{ ...columns[1], aggregator: () => ({ sum: 191 }) }],
            });

            expect(getAggregates(root)).toEqual(['']);
            expect(warn).toHaveBeenCalledTimes(1);
            expect(warn.mock.calls[0][0]).toContain('"age"');
        });

        it('draws the table without a totals row when `aggregates` is null', async () => {
            const { root } = await renderTable({
                data,
                columns,
                aggregates: null,
            });

            expect(getRows(root)).toHaveLength(5);
            expect(getTotalsStrip(root)).toBeNull();
            expect(getAggregatesReadWithTheirColumns(root)).toEqual([]);
        });

        describe.each([
            { scrollbars: 'scrollbars that take up space', takeUpSpace: true },
            { scrollbars: 'floating scrollbars', takeUpSpace: false },
        ])('in a table that scrolls sideways, with $scrollbars', (kind) => {
            const wideColumns: Column[] = [
                { field: 'name', title: 'Name' },
                { field: 'age', title: 'Age' },
                { field: 'city', title: 'City' },
                { field: 'country', title: 'Country' },
                { field: 'company', title: 'Company' },
            ];
            const createRows = (count: number) =>
                Array.from({ length: count }, (_, index) => ({
                    id: index + 1,
                    name: `A person with a rather long name, number ${index + 1}`,
                    age: index + 20,
                    city: 'A town with a long name, by a river',
                    country: 'A country that is far away from here',
                    company: 'A company that sells tables and chairs',
                }));

            const renderWideTable = async (props: Record<string, any>) => {
                const result = await renderTable({
                    columns: wideColumns,
                    aggregates: [
                        { field: 'age', value: 191 },
                        { field: 'company', value: 'Many' },
                    ],
                    ...props,
                });
                const size = kind.takeUpSpace ? '15px' : '0';
                const style = document.createElement('style');
                style.textContent = `div::-webkit-scrollbar { width: ${size}; height: ${size}; }`;
                getTable(result.root).shadowRoot.append(style);
                await result.waitForChanges();

                const scroller = getScrollContainer(result.root);
                expect(scroller.scrollWidth).toBeGreaterThan(
                    scroller.clientWidth
                );
                expect(scroller.offsetHeight - scroller.clientHeight).toBe(
                    kind.takeUpSpace ? 15 : 0
                );

                return { ...result, scroller: scroller };
            };

            const expectTotalsBelowTheirColumns = (root: HTMLElement) => {
                const totals = getAggregateCells(root);
                const headers = getHeaders(root);
                expect(totals.length).toBeGreaterThanOrEqual(headers.length);

                for (const [index, header] of headers.entries()) {
                    const total = totals[index].getBoundingClientRect();
                    const column = header.getBoundingClientRect();
                    expect(
                        Math.abs(total.left - column.left),
                        `left edge of total ${index}`
                    ).toBeLessThan(1);
                    expect(
                        Math.abs(total.width - column.width),
                        `width of total ${index}`
                    ).toBeLessThan(1);
                }
            };

            it.each([
                { height: 'taller', rows: 40 },
                { height: 'shorter', rows: 3 },
            ])(
                'keeps the aggregates at the bottom, clear of the horizontal scrollbar, when the rows are $height than the table',
                async ({ rows }) => {
                    const { root, scroller } = await renderWideTable({
                        data: createRows(rows),
                    });
                    const totals = getTotalsStrip(root).getBoundingClientRect();

                    expect(Math.round(totals.bottom)).toBe(
                        Math.round(root.getBoundingClientRect().bottom)
                    );
                    expect(Math.round(totals.top)).toBeGreaterThanOrEqual(
                        Math.round(scroller.getBoundingClientRect().bottom)
                    );
                    expect(Math.round(totals.height)).toBe(24);
                }
            );

            it('keeps each aggregate below its column while the table scrolls sideways', async () => {
                const { root, scroller, waitForChanges } =
                    await renderWideTable({ data: createRows(40) });

                scroller.scrollLeft = 120;
                await waitForChanges();
                expect(scroller.scrollLeft).toBe(120);
                expectTotalsBelowTheirColumns(root);

                scroller.scrollLeft = scroller.scrollWidth;
                await waitForChanges();
                expect(scroller.scrollLeft).toBeGreaterThan(120);
                expectTotalsBelowTheirColumns(root);
            });

            it('keeps each aggregate below its column after a column is resized', async () => {
                const { root, scroller, waitForChanges } =
                    await renderWideTable({ data: createRows(3) });
                const getWidth = () =>
                    getHeader(root, 0).getBoundingClientRect().width;
                const widthBefore = getWidth();
                const handle = getResizeHandle(root, 0);
                const start = centerOf(handle);

                await drag(handle, { x: start.x - 80, y: start.y });
                await waitForChanges();
                scroller.scrollLeft = scroller.scrollWidth;
                await waitForChanges();

                expect(getWidth()).toBeLessThan(widthBefore);
                expectTotalsBelowTheirColumns(root);
            });

            it('keeps each aggregate below its column after a column is moved', async () => {
                const { root, waitForChanges } = await renderWideTable({
                    data: createRows(3),
                    movableColumns: true,
                });

                await dragHeader(root, 0, 1);
                await waitForChanges();

                expect(getHeaderTitles(root).slice(0, 2)).toEqual([
                    'Age',
                    'Name',
                ]);
                expect(getAggregates(root).slice(0, 2)).toEqual(['191', '']);
                expectTotalsBelowTheirColumns(root);
            });

            it('keeps the cell below the checkboxes in place while the aggregates scroll sideways', async () => {
                const { root, scroller, waitForChanges } =
                    await renderWideTable({
                        data: createRows(3),
                        selectable: true,
                    });
                const belowCheckboxes = getTotalsStrip(root).firstElementChild;

                scroller.scrollLeft = scroller.scrollWidth;
                await waitForChanges();

                expect(
                    Math.round(belowCheckboxes.getBoundingClientRect().left)
                ).toBe(Math.round(root.getBoundingClientRect().left));
                expectTotalsBelowTheirColumns(root);
            });

            it('keeps each aggregate below its column when it is laid out inside a scaled parent, and after the scale is gone', async () => {
                const { root, scroller, waitForChanges } =
                    await renderWideTable({
                        data: createRows(3),
                        selectable: true,
                    });
                const parent = root.parentElement;

                parent.style.transform = 'scale(0.5)';
                root.style.width = '550px';
                await waitForChanges();
                scroller.scrollLeft = 100;
                await waitForChanges();
                expectTotalsBelowTheirColumns(root);

                parent.style.transform = '';
                await waitForChanges();
                expectTotalsBelowTheirColumns(root);
            });
        });

        it('keeps the aggregates at the bottom of a table that is taller than its rows', async () => {
            const { root } = await renderTable({
                data,
                columns,
                aggregates: [{ field: 'age', value: 191 }],
            });
            const heights = getRows(root).map(
                (row) => row.getBoundingClientRect().height
            );

            expect(
                Math.round(getTotalsStrip(root).getBoundingClientRect().bottom)
            ).toBe(Math.round(root.getBoundingClientRect().bottom));
            expect(new Set(heights).size).toBe(1);
        });

        it('keeps the aggregates in the table too, without height, where a screen reader reads each one with its column', async () => {
            const { root } = await renderTable({
                data,
                columns,
                aggregates: [{ field: 'age', value: 191 }],
            });
            const row = found(
                getTable(root).shadowRoot.querySelector<HTMLElement>(
                    'table > tfoot > tr'
                ),
                'row of aggregates in the table'
            );

            expect(getAggregatesReadWithTheirColumns(root)).toEqual([
                '',
                '191',
            ]);
            expect(row.getBoundingClientRect().height).toBe(0);
            expect(getComputedStyle(row).display).toBe('table-row');
            expect(getComputedStyle(row).visibility).toBe('visible');
            expect(getTotalsStrip(root).getAttribute('aria-hidden')).toBe(
                'true'
            );
        });

        it('gives a screen reader each aggregate once, as a cell in the last row of the grid', async () => {
            await renderTable({
                data,
                columns,
                aggregates: [{ field: 'age', value: 191 }],
            });
            const { frameTree } = await cdp().send('Page.getFrameTree', {});
            const frameIds = [
                frameTree.frame.id,
                ...(frameTree.childFrames ?? []).map(
                    (child: any) => child.frame.id
                ),
            ];
            const trees = await Promise.all(
                frameIds.map((frameId: string) =>
                    cdp().send('Accessibility.getFullAXTree', { frameId })
                )
            );
            const nodes: any[] = trees.flatMap((tree: any) => tree.nodes);
            const byId = new Map(nodes.map((node) => [node.nodeId, node]));
            const childrenOf = (node: any, role: string) =>
                (node.childIds ?? [])
                    .map((id: string) => byId.get(id))
                    .filter((child: any) => child?.role?.value === role);
            const table = nodes.find((node) => node.role?.value === 'grid');
            const lastRow = childrenOf(table, 'rowgroup')
                .flatMap((group: any) => childrenOf(group, 'row'))
                .at(-1);
            const readAs191 = nodes.filter(
                (node) =>
                    !node.ignored &&
                    node.role?.value === 'StaticText' &&
                    node.name?.value === '191'
            );

            expect(
                childrenOf(lastRow, 'gridcell').map(
                    (cell: any) => cell.name?.value
                )
            ).toEqual(['', '191', '']);
            expect(readAs191).toHaveLength(1);
        });

        it('keeps the aggregates below their columns in a `lowDensity` table, which is narrower than its host', async () => {
            const { root } = await renderTable({
                data,
                columns,
                layout: 'lowDensity',
                aggregates: [{ field: 'age', value: 191 }],
            });
            const totals = getAggregateCells(root);

            expect(
                getHeader(root, 0).getBoundingClientRect().left -
                    root.getBoundingClientRect().left
            ).toBeGreaterThan(100);
            for (const [index, header] of getHeaders(root).entries()) {
                expect(
                    Math.abs(
                        totals[index].getBoundingClientRect().left -
                            header.getBoundingClientRect().left
                    )
                ).toBeLessThan(1);
            }
        });

        it('scrolls a row clear of the aggregates when it is brought into view from below', async () => {
            const manyRows = Array.from({ length: 60 }, (_, index) => ({
                id: index + 1,
                name: `Row ${index + 1}`,
            }));
            const { root, waitForChanges } = await renderTable({
                data: manyRows,
                columns,
                aggregates: [{ field: 'age', value: 191 }],
            });

            getRow(root, 40).scrollIntoView({ block: 'nearest' });
            await waitForChanges();

            expect(
                getRow(root, 40).getBoundingClientRect().bottom
            ).toBeLessThanOrEqual(
                getTotalsStrip(root).getBoundingClientRect().top + 1
            );
        });

        it('keeps its columns as wide as they were while it loads, until new rows are given', async () => {
            const { root, waitForChanges, setProps } =
                await renderRecordingTable({
                    data,
                    columns,
                    aggregates: [
                        {
                            field: 'age',
                            value: 'A total that is wider than every value',
                        },
                    ],
                });
            const getWidth = () =>
                Math.round(getHeader(root, 1).getBoundingClientRect().width);
            const widthWithTotal = getWidth();

            setProps({ loading: true });
            await waitForChanges();
            setProps({
                aggregates: [{ field: 'age', value: '…' }],
                data: [...data],
            });
            await waitForChanges();

            expect(getWidth()).toBe(widthWithTotal);

            setProps({ loading: false, data: [...data].reverse() });
            await waitForChanges();

            expect(getWidth()).toBeLessThan(widthWithTotal);
        });

        it('fits its columns to new rows that are given as loading starts', async () => {
            const { root, waitForChanges, setProps } = await renderTable({
                data: [
                    {
                        id: 1,
                        name: 'A name that is much wider than an age',
                        age: 30,
                    },
                ],
                columns,
            });
            const getWidth = () =>
                Math.round(getHeader(root, 0).getBoundingClientRect().width);
            const widthOfLongName = getWidth();

            setProps({ data: [{ id: 2, name: 'Ann', age: 4 }], loading: true });
            await waitForChanges();

            expect(getWidth()).toBeLessThan(widthOfLongName);
        });

        it('keeps each column as wide as it was when the columns change place as loading starts', async () => {
            const { root, waitForChanges, setProps } = await renderTable({
                data: [
                    {
                        id: 1,
                        name: 'A name that is much wider than an age',
                        age: 30,
                    },
                ],
                columns,
            });
            const getWidth = (index: number) =>
                Math.round(
                    getHeader(root, index).getBoundingClientRect().width
                );
            const widthOfAge = getWidth(1);
            expect(widthOfAge).toBeLessThan(getWidth(0));

            setProps({ columns: [columns[1], columns[0]], loading: true });
            await waitForChanges();

            expect(getHeaderTitles(root)).toEqual(['Age', 'Name']);
            expect(getWidth(0)).toBe(widthOfAge);
        });

        it('keeps the columns as wide as they were when they change place after loading has started', async () => {
            const { root, waitForChanges, setProps } = await renderTable({
                data,
                columns,
                aggregates: [
                    {
                        field: 'age',
                        value: 'A total that is wider than every value',
                    },
                ],
            });
            const getWidth = (index: number) =>
                Math.round(
                    getHeader(root, index).getBoundingClientRect().width
                );
            const widthWithTotal = getWidth(1);

            setProps({ loading: true });
            await waitForChanges();
            setProps({ columns: [columns[1], columns[0]] });
            await waitForChanges();
            setProps({
                aggregates: [{ field: 'age', value: '…' }],
                data: [...data],
            });
            await waitForChanges();

            expect(getHeaderTitles(root)).toEqual(['Age', 'Name']);
            expect(getWidth(0)).toBe(widthWithTotal);
        });

        it('keeps the cell below the checkboxes above the aggregates when the table scrolls sideways', async () => {
            const { root } = await renderTable({
                data,
                columns,
                selectable: true,
                aggregates: [{ field: 'age', value: 191 }],
            });
            const [belowCheckboxes, firstAggregate] =
                getTotalsStrip(root).children;
            const getZIndex = (cell: Element) =>
                Number(getComputedStyle(cell).zIndex) || 0;

            expect(getComputedStyle(belowCheckboxes).position).toBe('sticky');
            expect(getZIndex(belowCheckboxes)).toBeGreaterThan(
                getZIndex(firstAggregate)
            );
        });
    });

    describe('moving columns', () => {
        const dragFirstHeaderPastSecond = async (
            root: HTMLElement,
            beforeLettingGo: () => Promise<void> = async () => {},
            pressedElement: Element = getHeader(root, 0)
        ) => {
            const first = getHeader(root, 0).getBoundingClientRect();
            const pointer = (type: string, x: number) =>
                new PointerEvent(type, {
                    bubbles: true,
                    button: 0,
                    pointerId: 1,
                    clientX: x,
                    clientY: first.top + 2,
                });

            pressedElement.dispatchEvent(
                pointer('pointerdown', first.left + 10)
            );
            globalThis.dispatchEvent(pointer('pointermove', first.left + 20));
            await beforeLettingGo();
            const target = getHeader(root, 1).getBoundingClientRect();
            globalThis.dispatchEvent(pointer('pointerup', target.right - 2));
        };

        it('does not count a header that a header component draws inside itself as a column', async () => {
            const tagName = 'test-header-with-a-table';
            defineElementThatDraws(
                tagName,
                '<table><tr><th data-index="0">x</th></tr></table>'
            );
            const { root, events, waitForChanges } = await renderRecordingTable(
                {
                    data,
                    columns: [
                        columns[0],
                        { ...columns[1], headerComponent: { name: tagName } },
                        { field: 'id', title: 'Id' },
                    ],
                    movableColumns: true,
                }
            );

            await dragFirstHeaderPastSecond(root);
            await waitForChanges();

            expect(events).toEqual(['changeColumns: Age, Name, Id']);
        });

        it('does not move a column that is dragged by a button in its header component', async () => {
            const tagName = 'test-header-with-a-button';
            defineElementThatDraws(tagName, '<button>Filter</button>');
            const { root, events, waitForChanges } = await renderRecordingTable(
                {
                    data,
                    columns: [
                        { ...columns[0], headerComponent: { name: tagName } },
                        columns[1],
                    ],
                    movableColumns: true,
                }
            );

            await dragFirstHeaderPastSecond(
                root,
                undefined,
                getHeader(root, 0).querySelector(`${tagName} button`)
            );
            await waitForChanges();

            expect(events).toEqual([]);
        });

        it('does not move a column that is let go after `movableColumns` was turned off', async () => {
            const { root, events, waitForChanges, setProps } =
                await renderRecordingTable({
                    data,
                    columns,
                    movableColumns: true,
                });

            await dragFirstHeaderPastSecond(root, async () => {
                setProps({ movableColumns: false });
                await waitForChanges();
            });
            await waitForChanges();

            expect(events).toEqual([]);
            expect(getHeaderTitles(root)).toEqual(['Name', 'Age']);
        });

        it('scrolls sideways while a column is dragged near the edge of the table', async () => {
            const { root } = await renderTable({
                data: [
                    {
                        id: 1,
                        name: 'A name that is much too long to fit '.repeat(5),
                        age: 'An age that is much too long to fit '.repeat(5),
                    },
                ],
                columns,
                movableColumns: true,
            });
            const scrollContainer = getScrollContainer(root);
            const edges = scrollContainer.getBoundingClientRect();
            const header = getHeader(root, 0).getBoundingClientRect();
            const start = { x: header.left + 80, y: header.top + 10 };
            const nearTheEdge = { x: edges.right - 4, y: start.y };

            await sendMouse('mouseMoved', start, 0);
            await sendMouse('mousePressed', start, 1);
            try {
                await wait(300);
                await sendMouse(
                    'mouseMoved',
                    { x: start.x + 20, y: start.y },
                    1
                );
                await sendMouse('mouseMoved', nearTheEdge, 1);
                await wait(300);

                expect(scrollContainer.scrollLeft).toBeGreaterThan(0);
            } finally {
                await sendMouse('mouseReleased', nearTheEdge, 0);
            }

            const whereItStopped = scrollContainer.scrollLeft;
            await wait(100);

            expect(scrollContainer.scrollLeft).toBe(whereItStopped);
        });

        it('moves a column that is dragged, and emits the new order', async () => {
            const changeColumns = vi.fn();
            const { root, events, waitForChanges } = await renderRecordingTable(
                {
                    data,
                    columns,
                    movableColumns: true,
                    onChangeColumns: changeColumns,
                }
            );

            await dragHeader(root, 0, 1);
            await waitForChanges();

            expect(events).toEqual([]);
            expect(changeColumns).toHaveBeenCalledTimes(1);
            expect(changeColumns.mock.calls[0][0].detail).toEqual([
                columns[1],
                columns[0],
            ]);
            expect(getHeaderTitles(root)).toEqual(['Age', 'Name']);
            expect(getFirstColumn(root)[0]).toBe('30');
        });

        const startDraggingHeader = async (root: HTMLElement, to = 1) => {
            const start = centerOf(getHeader(root, 0));
            const target = getHeader(root, to).getBoundingClientRect();
            const end = { x: target.right - 2, y: start.y };

            await sendMouse('mouseMoved', start, 0);
            await sendMouse('mousePressed', start, 1);
            let position = start;
            try {
                const firstStep = { x: start.x + 20, y: start.y };
                await sendMouse('mouseMoved', firstStep, 1);
                position = firstStep;
                await sendMouse('mouseMoved', end, 1);
            } catch (error) {
                await sendMouse('mouseReleased', position, 0);
                throw error;
            }

            return end;
        };

        it('ends a column drag when the pointer is released on an element that stops the event', async () => {
            const { root, events, waitForChanges } = await renderRecordingTable(
                { data, columns, movableColumns: true }
            );
            const stop = (event: Event) => event.stopPropagation();
            document.body.addEventListener('pointerup', stop);
            const header = getHeader(root, 0);
            const from = header.getBoundingClientRect();
            const to = getHeader(root, 1).getBoundingClientRect();
            const pointer = (type: string, x: number) =>
                new PointerEvent(type, {
                    bubbles: true,
                    composed: true,
                    button: 0,
                    pointerId: 1,
                    clientX: x,
                    clientY: from.top + 2,
                });

            header.dispatchEvent(pointer('pointerdown', from.left + 10));
            document.body.dispatchEvent(pointer('pointermove', from.left + 20));
            document.body.dispatchEvent(pointer('pointerup', to.right - 2));
            document.body.removeEventListener('pointerup', stop);
            await waitForChanges();

            expect(header.dataset.dragging).toBeUndefined();
            expect(events).toEqual(['changeColumns: Age, Name']);
        });

        it('moves nothing when the table is removed while a column is dragged', async () => {
            const changeColumns = vi.fn();
            const { root } = await renderTable({
                data,
                columns,
                movableColumns: true,
                onChangeColumns: changeColumns,
            });
            const end = await startDraggingHeader(root);
            try {
                expect(getHeader(root, 0).dataset.dragging).toBe('');
                root.remove();
            } finally {
                await sendMouse('mouseReleased', end, 0);
            }

            expect(changeColumns).not.toHaveBeenCalled();
            expect(getHeader(root, 0).dataset.dragging).toBeUndefined();
        });

        it('moves nothing when the columns change while a column is dragged', async () => {
            const changeColumns = vi.fn();
            const threeColumns = [...columns, { field: 'id', title: 'Id' }];
            const { root, waitForChanges, setProps } = await renderTable({
                data,
                columns: threeColumns,
                movableColumns: true,
                onChangeColumns: changeColumns,
            });
            const end = await startDraggingHeader(root, 2);
            try {
                setProps({
                    columns: [
                        { field: 'city', title: 'City' },
                        ...threeColumns,
                    ],
                });
                await waitForChanges();
            } finally {
                await sendMouse('mouseReleased', end, 0);
            }

            await waitForChanges();

            expect(changeColumns).not.toHaveBeenCalled();
            expect(getHeaderTitles(root)).toEqual([
                'City',
                'Name',
                'Age',
                'Id',
            ]);
        });

        it('does not sort the column that was dragged', async () => {
            const { root, events, waitForChanges } = await renderRecordingTable(
                { data, columns, movableColumns: true }
            );

            await dragHeader(root, 0, 1);
            await waitForChanges();

            expect(events).toEqual(['changeColumns: Age, Name']);
            expect(getSortDirection(root, 1)).toBe('none');
        });

        it('sorts a movable column when its header is pressed and released almost in place', async () => {
            const { root, events, waitForChanges } = await renderRecordingTable(
                { data, columns, movableColumns: true }
            );
            const start = centerOf(getHeader(root, 0));

            await drag(getHeader(root, 0), { x: start.x + 2, y: start.y });
            await waitForChanges();

            expect(events).toEqual(['sort: name DESC']);
            expect(getSortDirection(root, 0)).toBe('descending');
        });

        it('does not sort a column when a drag ends on the header it started on', async () => {
            const { root, events, waitForChanges } = await renderRecordingTable(
                { data, columns, movableColumns: true }
            );
            const start = centerOf(getHeader(root, 0));

            await drag(getHeader(root, 0), { x: start.x + 10, y: start.y });
            await waitForChanges();

            expect(events.filter((event) => event.startsWith('sort'))).toEqual(
                []
            );
        });

        it('keeps a dragged order when the same columns are given again', async () => {
            const { root, setProps, waitForChanges } = await renderTable({
                data,
                columns,
                movableColumns: true,
            });
            await dragHeader(root, 0, 1);
            await waitForChanges();

            setProps({ columns: [...columns] });
            await waitForChanges();

            expect(getHeaderTitles(root)).toEqual(['Age', 'Name']);
        });

        it('shows the order of a new `columns` value after a drag', async () => {
            const { root, setProps, waitForChanges } = await renderTable({
                data,
                columns,
                movableColumns: true,
            });
            await dragHeader(root, 0, 1);
            await waitForChanges();

            setProps({ columns: [...columns, { field: 'id', title: 'Id' }] });
            await waitForChanges();

            expect(getHeaderTitles(root)).toEqual(['Name', 'Age', 'Id']);
        });

        it('does not move columns unless `movableColumns` is set', async () => {
            const { root, events, waitForChanges } = await renderRecordingTable(
                { data, columns }
            );

            await dragHeader(root, 0, 1);
            await waitForChanges();

            expect(
                events.filter((event) => event.startsWith('change'))
            ).toEqual([]);
            expect(getHeaderTitles(root)).toEqual(['Name', 'Age']);
        });

        it('ignores another pointer while a column is dragged', async () => {
            const { root, events, waitForChanges } = await renderRecordingTable(
                { data, columns, movableColumns: true }
            );
            const target = getHeader(root, 1).getBoundingClientRect();
            const pointer = (type: string, pointerId: number, x: number) =>
                new PointerEvent(type, {
                    bubbles: true,
                    button: 0,
                    pointerId: pointerId,
                    clientX: x,
                    clientY: target.top + 2,
                });

            getHeader(root, 0).dispatchEvent(
                pointer('pointerdown', 1, target.left - 20)
            );
            globalThis.dispatchEvent(pointer('pointermove', 2, target.right));
            globalThis.dispatchEvent(pointer('pointerup', 2, target.right));
            await waitForChanges();

            expect(events).toEqual([]);

            globalThis.dispatchEvent(
                pointer('pointermove', 1, target.right - 2)
            );
            globalThis.dispatchEvent(pointer('pointerup', 1, target.right - 2));
            await waitForChanges();

            expect(events).toEqual(['changeColumns: Age, Name']);
        });

        it('drops a column where the pointer is let go, also when it did not move there first', async () => {
            const { root, events, waitForChanges } = await renderRecordingTable(
                { data, columns, movableColumns: true }
            );
            const first = getHeader(root, 0).getBoundingClientRect();
            const target = getHeader(root, 1).getBoundingClientRect();
            const pointer = (type: string, x: number) =>
                new PointerEvent(type, {
                    bubbles: true,
                    button: 0,
                    pointerId: 1,
                    clientX: x,
                    clientY: first.top + 2,
                });

            getHeader(root, 0).dispatchEvent(
                pointer('pointerdown', first.left + 10)
            );
            globalThis.dispatchEvent(pointer('pointermove', first.left + 20));
            globalThis.dispatchEvent(pointer('pointerup', target.right - 2));
            await waitForChanges();

            expect(events).toEqual(['changeColumns: Age, Name']);
        });
    });

    describe('resizing columns', () => {
        const resize = async (root: HTMLElement, index: number, by: number) => {
            const handle = getResizeHandle(root, index);
            const start = centerOf(handle);

            await drag(handle, { x: start.x + by, y: start.y });
        };
        const getWidth = (root: HTMLElement, index: number) =>
            Math.round(getHeader(root, index).getBoundingClientRect().width);

        it('gives a column the width it is dragged to', async () => {
            const { root, waitForChanges } = await renderTable({
                data,
                columns,
            });
            const widthBefore = getWidth(root, 0);

            await resize(root, 0, 80);
            await waitForChanges();

            expect(getWidth(root, 0) - widthBefore).toBeCloseTo(80, -1);
            expect(
                Math.round(getCell(root, 0).getBoundingClientRect().width)
            ).toBe(getWidth(root, 0));
        });

        it('fits a resized column to its content again when its handle is double-clicked', async () => {
            const { root, waitForChanges } = await renderTable({
                data,
                columns,
            });
            const widthBefore = getWidth(root, 0);
            await resize(root, 0, 80);
            await waitForChanges();
            expect(getWidth(root, 0)).toBeGreaterThan(widthBefore);

            getResizeHandle(root, 0).dispatchEvent(
                new MouseEvent('dblclick', { bubbles: true })
            );
            await waitForChanges();

            expect(getWidth(root, 0)).toBe(widthBefore);
        });

        it('fits a resized column to its content on a double-click after the table has been loading', async () => {
            const { root, waitForChanges, setProps } = await renderTable({
                data,
                columns,
            });
            const widthBefore = getWidth(root, 0);
            await resize(root, 0, 80);
            await waitForChanges();
            expect(getWidth(root, 0)).toBeGreaterThan(widthBefore);
            setProps({ loading: true });
            await waitForChanges();
            setProps({ loading: false });
            await waitForChanges();

            getResizeHandle(root, 0).dispatchEvent(
                new MouseEvent('dblclick', { bubbles: true })
            );
            await waitForChanges();

            expect(getWidth(root, 0)).toBe(widthBefore);
        });

        it('gives a width only to the column that is resized, when two columns show the same field', async () => {
            const { root, waitForChanges } = await renderTable({
                data,
                columns: [
                    { field: 'name', title: 'Name' },
                    { field: 'name', title: 'Also name' },
                ],
            });
            const widthBefore = getWidth(root, 0);
            const widthOfTheOther = getWidth(root, 1);

            await resize(root, 0, 80);
            await waitForChanges();

            expect(getWidth(root, 0)).toBeGreaterThan(widthBefore);
            expect(getWidth(root, 1)).toBe(widthOfTheOther);
            expect(getHeader(root, 1).style.width).toBe('');
        });

        it('puts a column back to its width when another column starts to be resized before it is let go', async () => {
            const { root } = await renderTable({ data, columns });
            const widthBefore = getWidth(root, 0);
            const pointer = (type: string, pointerId: number, x: number) =>
                new PointerEvent(type, {
                    bubbles: true,
                    button: 0,
                    pointerId: pointerId,
                    clientX: x,
                });
            const first = getResizeHandle(root, 0).getBoundingClientRect();

            getResizeHandle(root, 0).dispatchEvent(
                pointer('pointerdown', 1, first.left)
            );
            globalThis.dispatchEvent(
                pointer('pointermove', 1, first.left + 90)
            );
            expect(getWidth(root, 0)).toBeGreaterThan(widthBefore);

            const second = getResizeHandle(root, 1).getBoundingClientRect();
            getResizeHandle(root, 1).dispatchEvent(
                pointer('pointerdown', 2, second.left)
            );

            expect(getWidth(root, 0)).toBe(widthBefore);

            globalThis.dispatchEvent(pointer('pointerup', 2, second.left));
            globalThis.dispatchEvent(pointer('pointerup', 1, first.left));
        });

        it('goes back to the width from before both drags when a second resize of the same column is cancelled', async () => {
            const { root } = await renderTable({ data, columns });
            const widthBefore = getWidth(root, 0);
            const handle = getResizeHandle(root, 0);
            const edge = handle.getBoundingClientRect();
            const pointer = (type: string, pointerId: number, x: number) =>
                new PointerEvent(type, {
                    bubbles: true,
                    button: 0,
                    pointerId: pointerId,
                    clientX: x,
                });

            handle.dispatchEvent(pointer('pointerdown', 1, edge.left));
            globalThis.dispatchEvent(pointer('pointermove', 1, edge.left + 90));
            expect(getWidth(root, 0)).toBeGreaterThan(widthBefore);
            handle.dispatchEvent(pointer('pointerdown', 2, edge.left + 90));
            globalThis.dispatchEvent(
                pointer('pointercancel', 2, edge.left + 90)
            );

            expect(getWidth(root, 0)).toBe(widthBefore);

            globalThis.dispatchEvent(pointer('pointerup', 1, edge.left));
        });

        it('keeps the widths of two columns apart when their field and title only differ in where a colon is', async () => {
            const { root, waitForChanges } = await renderTable({
                data: [{ id: 1, 'a:b': 'One', a: 'Two' }],
                columns: [
                    { field: 'a:b', title: 'c' },
                    { field: 'a', title: 'b:c' },
                ],
            });

            await resize(root, 0, 80);
            await waitForChanges();

            expect(getHeader(root, 0).style.width).not.toBe('');
            expect(getHeader(root, 1).style.width).toBe('');
        });

        it('goes back to the width it had when a resize is cancelled', async () => {
            const { root, waitForChanges } = await renderTable({
                data,
                columns,
            });
            const handle = getResizeHandle(root, 0);
            const widthBefore = getWidth(root, 0);
            const edge = handle.getBoundingClientRect();
            const pointer = (type: string, x: number) =>
                new PointerEvent(type, {
                    bubbles: true,
                    button: 0,
                    pointerId: 1,
                    clientX: x,
                    clientY: edge.top,
                });

            handle.dispatchEvent(pointer('pointerdown', edge.left));
            globalThis.dispatchEvent(pointer('pointermove', edge.left + 90));
            expect(getWidth(root, 0)).toBeGreaterThan(widthBefore);

            globalThis.dispatchEvent(pointer('pointercancel', edge.left + 90));
            await waitForChanges();

            expect(getWidth(root, 0)).toBe(widthBefore);
        });

        it('does not give the rows of the next page the width of a resize that was cancelled after the table started loading', async () => {
            const { root, waitForChanges, setProps } = await renderTable({
                data: data.map((row) => ({ ...row, name: 'Ada' })),
                columns,
                pageSize: 2,
            });
            const handle = getResizeHandle(root, 0);
            const widthBefore = getWidth(root, 0);
            const edge = handle.getBoundingClientRect();
            const pointer = (type: string, x: number) =>
                new PointerEvent(type, {
                    bubbles: true,
                    button: 0,
                    pointerId: 1,
                    clientX: x,
                    clientY: edge.top,
                });

            handle.dispatchEvent(pointer('pointerdown', edge.left));
            globalThis.dispatchEvent(pointer('pointermove', edge.left + 90));
            setProps({ loading: true });
            await waitForChanges();
            globalThis.dispatchEvent(pointer('pointercancel', edge.left + 90));
            setProps({ page: 2 });
            await waitForChanges();

            expect(getCurrentPage(root)).toBe(2);
            expect(getWidth(root, 0)).toBe(widthBefore);
        });

        it('does not give the rows of the next page the width of a resize that was cancelled after the table had loaded', async () => {
            const { root, waitForChanges, setProps } = await renderTable({
                data: data.map((row) => ({ ...row, name: 'Ada' })),
                columns,
                pageSize: 2,
            });
            const handle = getResizeHandle(root, 0);
            const widthBefore = getWidth(root, 0);
            const edge = handle.getBoundingClientRect();
            const pointer = (type: string, x: number) =>
                new PointerEvent(type, {
                    bubbles: true,
                    button: 0,
                    pointerId: 1,
                    clientX: x,
                    clientY: edge.top,
                });

            handle.dispatchEvent(pointer('pointerdown', edge.left));
            globalThis.dispatchEvent(pointer('pointermove', edge.left + 90));
            setProps({ loading: true });
            await waitForChanges();
            setProps({ loading: false });
            await waitForChanges();
            globalThis.dispatchEvent(pointer('pointercancel', edge.left + 90));
            setProps({ page: 2 });
            await waitForChanges();

            expect(getCurrentPage(root)).toBe(2);
            expect(getWidth(root, 0)).toBe(widthBefore);
        });

        it('leaves a table that a cell draws inside itself alone', async () => {
            const tagName = 'test-cell-with-a-table';
            defineElementThatDraws(
                tagName,
                '<table><tr><td>a</td><td>b</td></tr></table>'
            );

            const { root, waitForChanges } = await renderTable({
                data,
                columns: [
                    { field: 'name', title: 'Name' },
                    {
                        field: 'age',
                        title: 'Age',
                        component: { name: tagName },
                    },
                ],
            });
            const widthBefore = getWidth(root, 0);

            await resize(root, 0, 80);
            await waitForChanges();

            const cellsInside = [
                ...getTable(root).shadowRoot.querySelectorAll<HTMLElement>(
                    `${tagName} td`
                ),
            ];
            expect(getWidth(root, 0)).toBeGreaterThan(widthBefore);
            expect(cellsInside.length).toBeGreaterThan(0);
            expect(cellsInside.map((cell) => cell.style.width)).toEqual(
                cellsInside.map(() => '')
            );
        });

        it('does not give the rows of the next page the width of a resize that another drag stopped after the table started loading', async () => {
            const { root, waitForChanges, setProps } = await renderTable({
                data: data.map((row) => ({ ...row, name: 'Ada' })),
                columns,
                pageSize: 2,
                movableColumns: true,
            });
            const widthBefore = getWidth(root, 0);
            const first = getResizeHandle(root, 0).getBoundingClientRect();
            const pointer = (type: string, pointerId: number, x: number) =>
                new PointerEvent(type, {
                    bubbles: true,
                    button: 0,
                    pointerId: pointerId,
                    clientX: x,
                    clientY: first.top,
                });

            getResizeHandle(root, 0).dispatchEvent(
                pointer('pointerdown', 1, first.left)
            );
            globalThis.dispatchEvent(
                pointer('pointermove', 1, first.left + 90)
            );
            setProps({ loading: true });
            await waitForChanges();
            const second = getHeader(root, 1).getBoundingClientRect();
            getHeader(root, 1).dispatchEvent(
                pointer('pointerdown', 2, second.left + 10)
            );
            globalThis.dispatchEvent(pointer('pointerup', 2, second.left + 10));
            setProps({ page: 2 });
            await waitForChanges();

            expect(getCurrentPage(root)).toBe(2);
            expect(getWidth(root, 0)).toBe(widthBefore);
        });

        it('keeps the widths of the columns when the rows are taken away as the table starts loading', async () => {
            const { root, waitForChanges, setProps } = await renderTable({
                data: data.map((row) => ({
                    ...row,
                    name: 'A name that is much longer than the title',
                })),
                columns,
            });
            const widthBefore = getWidth(root, 0);

            setProps({ loading: true, data: [] });
            await waitForChanges();

            expect(getRows(root)).toEqual([]);
            expect(getWidth(root, 0)).toBe(widthBefore);
        });

        it('keeps the widths of the columns when the table starts loading inside a scaled parent', async () => {
            const { root, waitForChanges, setProps } = await renderTable({
                data: data.map((row) => ({
                    ...row,
                    name: 'A name that is much longer than the title',
                })),
                columns,
            });
            const widthBefore = getWidth(root, 0);
            const parent = root.parentElement;

            parent.style.transform = 'scale(0.5)';
            setProps({ loading: true, data: [] });
            await waitForChanges();
            parent.style.transform = '';
            await waitForChanges();

            expect(getRows(root)).toEqual([]);
            expect(getWidth(root, 0)).toBe(widthBefore);
        });

        it('keeps the widths of the columns when copies of the columns are given after loading has started', async () => {
            const { root, waitForChanges, setProps } = await renderTable({
                data: data.map((row) => ({
                    ...row,
                    name: 'A name that is much longer than the title',
                })),
                columns,
            });
            const widthBefore = getWidth(root, 0);

            setProps({ loading: true });
            setProps({ columns: columns.map((column) => ({ ...column })) });
            await waitForChanges();
            setProps({ data: [] });
            await waitForChanges();

            expect(getRows(root)).toEqual([]);
            expect(getWidth(root, 0)).toBe(widthBefore);
        });

        it('keeps the width of a column while loading when its handle is pressed and let go without moving', async () => {
            const { root, waitForChanges, setProps } = await renderTable({
                data: data.map((row) => ({
                    ...row,
                    name: 'A name that is much longer than the title',
                })),
                columns,
            });
            const widthBefore = getWidth(root, 0);
            setProps({ loading: true, data: [] });
            await waitForChanges();
            const handle = getResizeHandle(root, 0);
            const edge = handle.getBoundingClientRect();
            const pointer = (type: string) =>
                new PointerEvent(type, {
                    bubbles: true,
                    button: 0,
                    pointerId: 1,
                    clientX: edge.left,
                    clientY: edge.top,
                });

            handle.dispatchEvent(pointer('pointerdown'));
            globalThis.dispatchEvent(pointer('pointerup'));
            await waitForChanges();

            expect(getWidth(root, 0)).toBe(widthBefore);
        });

        it('fits a column to new rows when a resize started while loading is cancelled after they came', async () => {
            const { root, waitForChanges, setProps } = await renderTable({
                data: data.map((row) => ({
                    ...row,
                    name: 'A name that is much longer than the title',
                })),
                columns,
            });
            const widthBefore = getWidth(root, 0);
            setProps({ loading: true });
            await waitForChanges();
            const handle = getResizeHandle(root, 0);
            const edge = handle.getBoundingClientRect();
            const pointer = (type: string, x: number) =>
                new PointerEvent(type, {
                    bubbles: true,
                    button: 0,
                    pointerId: 1,
                    clientX: x,
                });

            handle.dispatchEvent(pointer('pointerdown', edge.left));
            globalThis.dispatchEvent(pointer('pointermove', edge.left + 20));
            setProps({ data: [{ id: 9, name: 'Ann', age: 4 }] });
            await waitForChanges();
            globalThis.dispatchEvent(pointer('pointercancel', edge.left + 20));
            setProps({ loading: false });
            await waitForChanges();

            expect(getWidth(root, 0)).toBeLessThan(widthBefore);
        });

        it('does not sort a column that is resized', async () => {
            const { root, events, waitForChanges } = await renderRecordingTable(
                { data, columns }
            );

            await resize(root, 0, 80);
            await waitForChanges();

            expect(events).toEqual([]);
        });

        it('keeps the width of a resized column when the rows are sorted and paged', async () => {
            const { root, waitForChanges } = await renderTable({
                data,
                columns,
                pageSize: 2,
            });
            await resize(root, 0, 80);
            await waitForChanges();
            const resized = getWidth(root, 0);

            clickHeader(root, 1);
            await waitForChanges();
            expect(getWidth(root, 0)).toBe(resized);

            clickPage(root, 2);
            await waitForChanges();
            expect(getWidth(root, 0)).toBe(resized);
        });

        it('keeps the width of a resized column when the data changes', async () => {
            const { root, waitForChanges, setProps } = await renderTable({
                data,
                columns,
            });
            await resize(root, 0, 80);
            await waitForChanges();
            const resized = getWidth(root, 0);

            setProps({ data: [...data].reverse() });
            await waitForChanges();

            expect(getWidth(root, 0)).toBe(resized);
        });

        it('ignores another pointer while a column is resized', async () => {
            const { root, waitForChanges } = await renderTable({
                data,
                columns,
            });
            const handle = getResizeHandle(root, 0);
            const widthBefore = getWidth(root, 0);
            const edge = handle.getBoundingClientRect();
            const pointer = (type: string, pointerId: number, x: number) =>
                new PointerEvent(type, {
                    bubbles: true,
                    button: 0,
                    pointerId: pointerId,
                    clientX: x,
                    clientY: edge.top,
                });

            handle.dispatchEvent(pointer('pointerdown', 1, edge.left));
            globalThis.dispatchEvent(pointer('pointermove', 2, edge.left + 90));
            await waitForChanges();

            expect(getWidth(root, 0)).toBe(widthBefore);

            globalThis.dispatchEvent(pointer('pointerup', 1, edge.left));
        });

        it('has a wider handle in a taller header on a touch device, next to what the header holds', async () => {
            const measure = async () => {
                const { root } = await renderTable({
                    data,
                    columns: [
                        { ...columns[0], headerComponent: { name: 'input' } },
                        columns[1],
                    ],
                });

                return {
                    handle: getResizeHandle(root, 0).getBoundingClientRect(),
                    content: found(
                        getHeader(root, 0).querySelector('input'),
                        'component in the header'
                    ).getBoundingClientRect(),
                };
            };
            const emulateTouch = (enabled: boolean) =>
                cdp().send('Emulation.setTouchEmulationEnabled', { enabled });

            const withMouse = await measure();
            await emulateTouch(true);
            try {
                const withFinger = await measure();

                expect(matchMedia('(pointer: coarse)').matches).toBe(true);
                expect(withFinger.handle.width).toBeGreaterThan(
                    withMouse.handle.width * 3
                );
                expect(withFinger.handle.width).toBeGreaterThanOrEqual(24);
                expect(withFinger.handle.height).toBeGreaterThan(
                    withMouse.handle.height
                );
                expect(withFinger.content.right).toBeLessThanOrEqual(
                    withFinger.handle.left
                );
            } finally {
                await emulateTouch(false);
            }
        });
    });

    describe('moving rows', () => {
        const movable = () => ({
            data,
            columns,
            movableRows: true,
            sortableColumns: false,
        });

        it('emits nothing when the rows change while a row is dragged', async () => {
            const { root, events, waitForChanges, setProps } =
                await renderRecordingTable(movable());
            const start = centerOf(getRowHandle(root, 0));
            const end = { x: start.x, y: centerOf(getRow(root, 2)).y + 4 };

            await sendMouse('mouseMoved', start, 0);
            await sendMouse('mousePressed', start, 1);
            try {
                await wait(300);
                await sendMouse(
                    'mouseMoved',
                    { x: start.x, y: start.y + 10 },
                    1
                );
                await sendMouse(
                    'mouseMoved',
                    { x: start.x, y: (start.y + end.y) / 2 },
                    1
                );
                expect(
                    found(
                        getTable(root).shadowRoot.querySelector('tbody'),
                        'table body'
                    ).classList.contains('has-an-item-which-is-being-dragged')
                ).toBe(true);
                setProps({ data: [{ id: 9, name: 'Zed', age: 1 }, ...data] });
                await waitForChanges();
                await sendMouse('mouseMoved', end, 1);
            } finally {
                await sendMouse('mouseReleased', end, 0);
            }

            await waitForChanges();

            expect(events).toEqual([]);
            expect(getFirstColumn(root)).toEqual([
                'Zed',
                ...data.map((row) => row.name),
            ]);
        });

        it('shows a drag handle on each row', async () => {
            const { root } = await renderTable(movable());

            expect(
                getRows(root).map((_, index) => !!getRowHandle(root, index))
            ).toEqual([true, true, true, true, true]);
        });

        it('has the dots of the drag handle in the middle of the row', async () => {
            const { root } = await renderTable(movable());
            const middleOf = (element: Element) => {
                const rect = element.getBoundingClientRect();

                return rect.top + rect.height / 2;
            };
            const dots = found(
                getRowHandle(root, 0).querySelector('.drag-icon'),
                'dots of the drag handle'
            );

            expect(
                Math.abs(middleOf(dots) - middleOf(getRow(root, 0)))
            ).toBeLessThan(1);
        });

        it('emits where a row was dropped when it is dragged by its handle', async () => {
            const reorder = vi.fn();
            const { root, events, waitForChanges } = await renderRecordingTable(
                { ...movable(), onReorder: reorder }
            );
            await dragRow(root, 0, 2);
            await waitForChanges();

            expect(events).toEqual([]);
            expect(reorder).toHaveBeenCalledTimes(1);
            expect(reorder.mock.calls[0][0].detail).toEqual({
                fromRow: data[0],
                toRow: data[2],
                above: false,
            });
        });

        it('emits that a row was dropped above another one when it is dragged to the top', async () => {
            const { root, events, waitForChanges } =
                await renderRecordingTable(movable());
            await dragRow(root, 3, 0);
            await waitForChanges();

            expect(events).toEqual(['reorder: 4 above 1']);
        });

        it('does not activate a row after it was dragged', async () => {
            const { root, events, waitForChanges } =
                await renderRecordingTable(movable());
            await dragRow(root, 0, 2);
            await waitForChanges();

            expect(events).toEqual(['reorder: 1 below 3']);
        });

        it('leaves the rows in the order of `data` after a drop, and shows the order it is given next', async () => {
            const { root, setProps, waitForChanges } =
                await renderTable(movable());
            const names = data.map((row) => row.name);

            await dragRow(root, 0, 2);
            await waitForChanges();
            expect(getFirstColumn(root)).toEqual(names);

            const [first, second, third, ...rest] = data;
            setProps({ data: [second, third, first, ...rest] });
            await waitForChanges();
            expect(getFirstColumn(root)).toEqual([
                names[1],
                names[2],
                names[0],
                ...names.slice(3),
            ]);
        });

        it('lets a row be dragged again after a drop', async () => {
            const { root, events, waitForChanges } =
                await renderRecordingTable(movable());

            await dragRow(root, 0, 2);
            await waitForChanges();
            await dragRow(root, 3, 0);
            await waitForChanges();

            expect(events).toEqual([
                'reorder: 1 below 3',
                'reorder: 4 above 1',
            ]);
        });

        it('lets a row be dragged after the table is moved to another place in the page', async () => {
            const { root, events, waitForChanges } =
                await renderRecordingTable(movable());
            const parent = root.parentElement;
            root.remove();
            parent.append(root);

            await dragRow(root, 0, 2);
            await waitForChanges();

            expect(events).toEqual(['reorder: 1 below 3']);
        });

        it('does not activate a row when its handle is clicked', async () => {
            const { root, events, waitForChanges } =
                await renderRecordingTable(movable());

            click(getRowHandle(root, 1));
            await waitForChanges();

            expect(events).toEqual([]);
        });

        it('warns once when rows can be moved and columns sorted', async () => {
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

            const { waitForChanges, setProps } = await renderTable({
                data,
                columns,
                movableRows: true,
            });
            setProps({ movableRows: false });
            await waitForChanges();
            setProps({ movableRows: true });
            await waitForChanges();

            expect(warn).toHaveBeenCalledTimes(1);
            expect(warn.mock.calls[0][0]).toContain('`sortableColumns`');
        });

        it('names the drag handles in the `language` it is given', async () => {
            const { root } = await renderTable({
                ...movable(),
                language: 'sv',
            });

            expect(getRowHandle(root, 0).language).toBe('sv');
        });

        it('does not activate a row when a drag ends on the row it started on', async () => {
            const { root, events, waitForChanges } =
                await renderRecordingTable(movable());
            const cell = getCell(root, 0).getBoundingClientRect();

            await drag(getRowHandle(root, 0), {
                x: cell.left + 20,
                y: cell.top + cell.height / 2 + 8,
            });
            await waitForChanges();

            expect(events).toEqual([]);
        });
    });

    describe('layout', () => {
        const createWideData = () => [
            {
                id: 1,
                name: 'A name that is much too long to fit '.repeat(5),
                age: 'An age that is much too long to fit '.repeat(5),
            },
        ];

        it('makes each column as wide as its content by default, and lets the table scroll sideways', async () => {
            const { root } = await renderTable({
                data: createWideData(),
                columns,
            });
            const scrollContainer = getScrollContainer(root);

            expect(scrollContainer.scrollWidth).toBeGreaterThan(
                scrollContainer.clientWidth
            );
        });

        it('fits all columns into the width with `stretchColumns`', async () => {
            const { root } = await renderTable({
                data: createWideData(),
                columns,
                layout: 'stretchColumns',
            });
            const scrollContainer = getScrollContainer(root);
            const widths = getHeaders(root).map(
                (header) => header.getBoundingClientRect().width
            );

            expect(scrollContainer.scrollWidth).toBe(
                scrollContainer.clientWidth
            );
            expect(Math.round(widths[0])).toBe(Math.round(widths[1]));
        });

        it('stretches the last column with `stretchLastColumn`', async () => {
            const { root } = await renderTable({
                data,
                columns,
                layout: 'stretchLastColumn',
            });
            const headers = getHeaders(root);
            const lastHeader = getHeader(
                root,
                headers.length - 1
            ).getBoundingClientRect();

            expect(Math.round(lastHeader.right)).toBe(
                Math.round(
                    getScrollContainer(root).getBoundingClientRect().right
                )
            );
            expect(lastHeader.width).toBeGreaterThan(
                headers[0].getBoundingClientRect().width
            );
        });

        it('makes the rows taller with `lowDensity`, and marks the host with `has-low-density`', async () => {
            const getRowHeight = (root: HTMLElement) =>
                getRow(root, 1).getBoundingClientRect().top -
                getRow(root, 0).getBoundingClientRect().top;
            const normal = await renderTable({ data, columns });
            const normalHeight = getRowHeight(normal.root);
            expect(normal.root.classList.contains('has-low-density')).toBe(
                false
            );

            const { root } = await renderTable({
                data,
                columns,
                layout: 'lowDensity',
            });

            expect(root.classList.contains('has-low-density')).toBe(true);
            expect(getRowHeight(root)).toBeGreaterThan(normalHeight);
        });

        it('makes a `lowDensity` table only as wide as its columns, in the middle of its host', async () => {
            const { root } = await renderTable({
                data,
                columns,
                layout: 'lowDensity',
            });
            const host = root.getBoundingClientRect();
            const headers = getHeaders(root).map((header) =>
                header.getBoundingClientRect()
            );
            const table = getTableBox(root);
            const spaceOnTheLeft = table.left - host.left;
            const spaceOnTheRight = host.right - table.right;

            expect(Math.abs(table.left - headers[0].left)).toBeLessThan(2);
            expect(Math.abs(table.right - headers.at(-1).right)).toBeLessThan(
                2
            );
            expect(spaceOnTheLeft).toBeGreaterThan(100);
            expect(Math.abs(spaceOnTheLeft - spaceOnTheRight)).toBeLessThan(2);
        });

        it('makes a table with only the class `has-low-density` as narrow, with rounded row ends', async () => {
            const { root, waitForChanges } = await renderTable({
                data,
                columns,
            });
            root.classList.add('has-low-density');
            await waitForChanges();
            const host = root.getBoundingClientRect();
            const lastHeader = getHeaders(root).at(-1).getBoundingClientRect();
            const table = getTableBox(root);
            const lastCell = getCells(getRow(root, 0)).at(-1);

            expect(Math.abs(table.right - lastHeader.right)).toBeLessThan(2);
            expect(table.left - host.left).toBeGreaterThan(100);
            expect(
                Math.abs(table.left - host.left - (host.right - table.right))
            ).toBeLessThan(2);
            expect(
                Math.abs(lastCell.getBoundingClientRect().right - table.right)
            ).toBeLessThan(2);
            expect(
                Number.parseFloat(
                    getComputedStyle(lastCell).borderTopRightRadius
                )
            ).toBeGreaterThan(0);
        });

        it('shows the pagination below the rows by default', async () => {
            const { root } = await renderTable({ data, columns, pageSize: 2 });

            expect(root.classList.contains('has-pagination-on-top')).toBe(
                false
            );
            expect(
                getShownPagination(root).getBoundingClientRect().top
            ).toBeGreaterThan(getRow(root, 0).getBoundingClientRect().top);
        });

        it('shows the pagination above the rows with `paginationLocation` set to `top`', async () => {
            const { root } = await renderTable({
                data,
                columns,
                pageSize: 2,
                paginationLocation: 'top',
            });

            expect(root.classList.contains('has-pagination-on-top')).toBe(true);
            expect(
                getShownPagination(root).getBoundingClientRect().bottom
            ).toBeLessThanOrEqual(
                getHeader(root, 0).getBoundingClientRect().top
            );
        });

        it('shows the empty message when there are no rows', async () => {
            const { root, setProps, waitForChanges } = await renderTable({
                data: [],
                columns,
                emptyMessage: 'Nothing here',
            });

            expect(getRows(root)).toHaveLength(0);
            expect(getHeaderTitles(root)).toEqual(['Name', 'Age']);
            expect(getEmptyMessage(root)).toBe('Nothing here');

            setProps({ data: data });
            await waitForChanges();

            expect(getEmptyMessage(root)).toBeNull();
        });

        it('shows no empty message without an `emptyMessage`', async () => {
            const { root } = await renderTable({ data: [], columns });

            expect(getEmptyMessage(root)).toBeNull();
        });

        it('shows a spinner instead of the empty message while loading', async () => {
            const { root } = await renderTable({
                data: [],
                columns,
                emptyMessage: 'Nothing here',
                loading: true,
            });

            expect(getEmptyMessage(root)).toBeNull();
            expect(isLoading(root)).toBe(true);
        });

        it('keeps the rows while loading', async () => {
            const { root } = await renderTable({
                data,
                columns,
                loading: true,
            });

            expect(getRows(root)).toHaveLength(5);
            expect(isLoading(root)).toBe(true);
        });

        it('marks the host with `has-pagination` when there is more than one page', async () => {
            const { root, setProps, waitForChanges } = await renderTable({
                columns,
                data,
                pageSize: 2,
            });
            expect(root.classList.contains('has-pagination')).toBe(true);

            setProps({ pageSize: 10 });
            await waitForChanges();
            expect(root.classList.contains('has-pagination')).toBe(false);
        });

        it('does not mark the host with `has-pagination` without a page size', async () => {
            const { root } = await renderTable({ columns, data });

            expect(root.classList.contains('has-pagination')).toBe(false);
        });

        it('lets a consumer hide the pagination of a single-page table', async () => {
            const { root, setProps, waitForChanges } = await renderTable({
                columns,
                data,
                pageSize: 10,
            });
            expect(isShown(getPagination(root))).toBe(true);

            root.style.setProperty(
                '--limel-table-single-page-paginator-display',
                'none'
            );

            expect(isShown(getPagination(root))).toBe(false);

            setProps({ pageSize: 2 });
            await waitForChanges();

            expect(isShown(getPagination(root))).toBe(true);
        });

        it('gives the active row a background of its own only when the consumer marks the host with `has-interactive-rows`', async () => {
            const props = {
                data,
                columns,
                activeRow: { id: 3 },
                style: {
                    '--contrast-100': '250, 250, 250',
                    '--contrast-200': '240, 240, 240',
                    '--mdc-theme-primary': 'rgb(0, 128, 128)',
                },
            };
            const plain = await renderTable(props);
            expect(getRowBackground(getRow(plain.root, 2))).toBe(
                getRowBackground(getRow(plain.root, 0))
            );

            const { root } = await renderTable({
                ...props,
                class: 'has-interactive-rows',
            });
            expect(getRowBackground(getRow(root, 2))).not.toBe(
                getRowBackground(getRow(root, 0))
            );
        });

        it('marks the active row with a dot, also without `has-interactive-rows`', async () => {
            const getDot = (row: Element) =>
                getComputedStyle(row.querySelector('td'), '::after').content;
            const props = { data, columns, activeRow: { id: 3 } };

            const plain = await renderTable(props);
            expect(getDot(getRow(plain.root, 2))).not.toBe('none');
            expect(getDot(getRow(plain.root, 0))).toBe('none');

            const { root } = await renderTable({
                ...props,
                class: 'has-interactive-rows',
                movableRows: true,
                selectable: true,
            });
            expect(getDot(getRow(root, 2))).not.toBe('none');
            expect(getDot(getRow(root, 0))).toBe('none');
        });

        it('keeps a column no wider than `--table-max-column-width`', async () => {
            const { root } = await renderTable({
                data: [
                    { id: 1, name: 'A name that is far too long '.repeat(8) },
                ],
                columns,
                style: { '--table-max-column-width': '10rem' },
            });

            expect(
                getHeader(root, 0).getBoundingClientRect().width
            ).toBeLessThanOrEqual(160);
            expect(
                getCell(root, 0).getBoundingClientRect().width
            ).toBeLessThanOrEqual(160);
        });

        it('scrolls its rows inside a `max-height`, with the pagination below them', async () => {
            const { root, waitForChanges } = await renderTable({
                data: Array.from({ length: 60 }, (_, index) => ({
                    id: index + 1,
                    name: `Row ${index + 1}`,
                })),
                columns,
                pageSize: 50,
            });
            Object.assign(root.style, { height: '', maxHeight: '300px' });
            await waitForChanges();
            const scrollContainer = getScrollContainer(root);
            const host = root.getBoundingClientRect();

            expect(host.height).toBe(300);
            expect(scrollContainer.scrollHeight).toBeGreaterThan(
                scrollContainer.clientHeight
            );
            expect(
                getShownPagination(root).getBoundingClientRect().bottom
            ).toBeLessThanOrEqual(host.bottom);
        });

        it('tells the pagination when the table is loading', async () => {
            const { root } = await renderTable({
                columns,
                data,
                pageSize: 2,
                loading: true,
            });

            expect(getShownPagination(root).loading).toBe(true);
        });

        describe('a cell whose component draws something tall', () => {
            const renderTableWithATallCell = async () => {
                defineElementThatDraws(
                    'test-cell-that-is-tall',
                    '<div style="height: 200px">Tall</div>'
                );

                return renderTable({
                    data,
                    columns: [
                        {
                            ...columns[0],
                            component: { name: 'test-cell-that-is-tall' },
                        },
                        columns[1],
                    ],
                });
            };
            const getRowHeight = (root: HTMLElement, rowIndex: number) =>
                getRow(root, rowIndex).getBoundingClientRect().height;

            it('keeps its row as high as the other rows by default', async () => {
                const { root } = await renderTableWithATallCell();

                expect(getRowHeight(root, 0)).toBe(36);
            });

            it('lets its row grow when `--table-max-row-height` is `none`', async () => {
                const { root, waitForChanges } =
                    await renderTableWithATallCell();
                root.style.setProperty('--table-max-row-height', 'none');
                await waitForChanges();

                expect(getRowHeight(root, 0)).toBeGreaterThanOrEqual(200);
            });

            it('leaves its row as high as `--table-max-row-height` allows', async () => {
                const { root, waitForChanges } =
                    await renderTableWithATallCell();
                root.style.setProperty('--table-max-row-height', '100px');
                await waitForChanges();

                expect(getRowHeight(root, 0)).toBe(100);
            });
        });
    });

    describe('scroll position', () => {
        const wideColumns = () =>
            Array.from({ length: 12 }, (_, index) => ({
                field: `field${index}`,
                title: `Column number ${index}`,
            }));
        const rowsNumbering = (length: number) =>
            Array.from({ length: length }, (_, index) => ({
                id: index + 1,
                field0: `Row ${index}`,
            }));
        const saved = { top: 300, left: 200 };

        async function renderAtPosition(props: Record<string, any> = {}) {
            const positions: { top: number; left: number }[] = [];
            const result = await render(
                <Table
                    columns={wideColumns()}
                    data={rowsNumbering(60)}
                    scrollPosition={saved}
                    style={{ width: '600px', height: '400px' }}
                    onChangeScrollPosition={(event: CustomEvent) => {
                        positions.push(event.detail);
                    }}
                    {...props}
                ></Table>
            );
            const scroller = await vi.waitFor(() => {
                const element = getScrollContainer(result.root);
                expect(element, 'the table was not drawn').not.toBeNull();

                return element;
            });

            return {
                ...result,
                scroller: scroller,
                positions: positions,
                waitForChanges: () => settle(result.waitForChanges),
            };
        }

        const positionOf = (scroller: HTMLElement) => ({
            top: scroller.scrollTop,
            left: scroller.scrollLeft,
        });

        const waitForPosition = (
            scroller: HTMLElement,
            position: { top: number; left: number }
        ) =>
            vi.waitFor(() => {
                expect(positionOf(scroller)).toEqual(position);
            });

        const beforeScrollTopIsSet = (
            scroller: HTMLElement,
            callback: () => void
        ) => {
            const native = Object.getOwnPropertyDescriptor(
                Element.prototype,
                'scrollTop'
            );
            Object.defineProperty(scroller, 'scrollTop', {
                configurable: true,
                get: () => native.get.call(scroller),
                set: (value: number) => {
                    callback();
                    native.set.call(scroller, value);
                },
            });
        };

        it('starts at the given position, and sends it once', async () => {
            const { scroller, positions, waitForChanges } =
                await renderAtPosition();
            await waitForChanges();

            expect(positionOf(scroller)).toEqual(saved);
            expect(positions).toEqual([saved]);
        });

        it('waits for the first rows of a remote table', async () => {
            const { scroller, positions, setProps, waitForChanges } =
                await renderAtPosition({
                    mode: 'remote',
                    data: [],
                    loading: true,
                });
            await waitForChanges();
            expect(positionOf(scroller)).toEqual({ top: 0, left: 0 });
            expect(positions).toEqual([]);

            setProps({ data: rowsNumbering(60), loading: false });
            await waitForChanges();

            expect(positionOf(scroller)).toEqual(saved);
            expect(positions).toEqual([saved]);
        });

        it('does not move again when the position given changes', async () => {
            const { scroller, setProps, waitForChanges } =
                await renderAtPosition();
            await waitForPosition(scroller, saved);

            setProps({
                scrollPosition: { top: 100, left: 50 },
                data: rowsNumbering(50),
            });
            await waitForChanges();

            expect(positionOf(scroller)).toEqual(saved);
        });

        it('takes no position that is given after the first rows', async () => {
            const { scroller, positions, setProps, waitForChanges } =
                await renderAtPosition({ scrollPosition: undefined });
            await waitForChanges();

            setProps({ scrollPosition: saved, data: rowsNumbering(50) });
            await waitForChanges();

            expect(positionOf(scroller)).toEqual({ top: 0, left: 0 });
            expect(positions).toEqual([]);
        });

        it('does not draw the table again for a new position', async () => {
            const data = rowsNumbering(60);
            const { root, setProps, waitForChanges } = await renderAtPosition({
                mode: 'remote',
                data: data,
            });
            await waitForChanges();

            data.push({ id: 61, field0: 'Row 60' });
            setProps({ scrollPosition: { top: 100, left: 50 } });
            await waitForChanges();

            expect(getRows(root)).toHaveLength(60);
        });

        it('takes no position that lacks a number, and warns', async () => {
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
            const { scroller, positions, waitForChanges } =
                await renderAtPosition({ scrollPosition: { top: 300 } });
            await waitForChanges();

            expect(positionOf(scroller)).toEqual({ top: 0, left: 0 });
            expect(positions).toEqual([]);
            expect(warn).toHaveBeenCalledWith(
                expect.stringContaining('`scrollPosition` has to have')
            );
        });

        it('stays where the user scrolled before the first rows', async () => {
            const { scroller, positions, setProps, waitForChanges } =
                await renderAtPosition({ mode: 'remote', data: [] });
            await waitForChanges();
            scroller.scrollLeft = 50;
            await waitForChanges();

            setProps({ data: rowsNumbering(60) });
            await waitForChanges();

            expect(positionOf(scroller)).toEqual({ top: 0, left: 50 });
            expect(positions).toEqual([{ top: 0, left: 50 }]);
        });

        it('stays where the user scrolls while it is still on its way', async () => {
            const { root, scroller, setProps, waitForChanges } =
                await renderAtPosition({
                    data: rowsNumbering(30),
                    scrollPosition: { top: 1500, left: 0 },
                });
            await vi.waitFor(() => {
                expect(scroller.scrollTop).toBeGreaterThan(0);
            });
            expect(getRows(root)).toHaveLength(30);

            scroller.scrollTop = 100;
            await nextFrame();
            await nextFrame();
            setProps({ data: rowsNumbering(100) });
            await waitForChanges();

            expect(scroller.scrollTop).toBe(100);
        });

        it('goes as far as it can when there are fewer rows, and sends where it got', async () => {
            const { scroller, positions } = await renderAtPosition({
                data: rowsNumbering(20),
                scrollPosition: { top: 100_000, left: 100_000 },
            });

            await vi.waitFor(() => {
                expect(positions.length).toBeGreaterThan(0);
            });

            const furthest = {
                top: scroller.scrollHeight - scroller.clientHeight,
                left: scroller.scrollWidth - scroller.clientWidth,
            };
            expect(furthest.top).toBeGreaterThan(0);
            expect(positionOf(scroller)).toEqual(furthest);
            expect(positions).toEqual([furthest]);
        });

        it('gets there when the cells grow after the first rows are drawn', async () => {
            const name = `limel-test-tall-cell-${switchedOn}`;
            const target = { top: 1500, left: 0 };
            const { scroller, positions } = await renderAtPosition({
                columns: [
                    {
                        field: 'field0',
                        title: 'Name',
                        component: { name: name },
                    },
                ],
                data: rowsNumbering(30),
                scrollPosition: target,
                style: {
                    width: '600px',
                    height: '400px',
                    '--table-max-row-height': 'none',
                },
            });
            await vi.waitFor(() => {
                expect(scroller.scrollTop).toBeGreaterThan(0);
            });
            expect(scroller.scrollTop).toBeLessThan(target.top);

            defineElementThatDraws(
                name,
                '<div style="height: 100px">Tall</div>'
            );

            await waitForPosition(scroller, target);
            await vi.waitFor(() => {
                expect(positions).toEqual([target]);
            });
        });

        it('waits until a hidden table is shown', async () => {
            const { root, scroller, positions, waitForChanges } =
                await renderAtPosition({
                    style: {
                        width: '600px',
                        height: '400px',
                        display: 'none',
                    },
                });
            await waitForChanges();
            await wait(700);
            expect(positions).toEqual([]);

            root.style.display = '';

            await waitForPosition(scroller, saved);
            await vi.waitFor(() => {
                expect(positions).toEqual([saved]);
            });
        });

        it('keeps waiting when hidden while it is still on its way', async () => {
            const target = { top: 1500, left: 0 };
            const hidden = {
                width: '600px',
                height: '400px',
                display: 'none',
            };
            const { root, scroller, setProps, waitForChanges } =
                await renderAtPosition({
                    data: rowsNumbering(30),
                    scrollPosition: target,
                    style: hidden,
                });
            await waitForChanges();
            let writes = 0;
            beforeScrollTopIsSet(scroller, () => {
                writes += 1;
                if (writes !== 1) {
                    return;
                }

                queueMicrotask(() => {
                    root.style.display = 'none';
                });
            });

            root.style.display = '';
            await vi.waitFor(() => {
                expect(writes).toBeGreaterThan(0);
            });
            await wait(200);
            setProps({ data: rowsNumbering(100) });
            await waitForChanges();
            root.style.display = '';

            await waitForPosition(scroller, target);
        });

        it('sends the position once when the last try still moves it', async () => {
            const { root, scroller, positions, waitForChanges } =
                await renderAtPosition({
                    data: rowsNumbering(20),
                    scrollPosition: { top: 100_000, left: 0 },
                    style: {
                        width: '600px',
                        height: '400px',
                        display: 'none',
                    },
                });
            await waitForChanges();
            let writes = 0;
            beforeScrollTopIsSet(scroller, () => {
                writes += 1;
                if (writes !== 30) {
                    return;
                }

                const spacer = document.createElement('div');
                spacer.style.height = '500px';
                scroller.append(spacer);
            });

            root.style.display = '';
            await vi.waitFor(() => {
                expect(writes).toBe(30);
            });
            await wait(200);

            expect(positions).toEqual([positionOf(scroller)]);
        });

        it('keeps the position it got, also when the object is changed', async () => {
            const position = { ...saved };
            const { root, scroller, waitForChanges } = await renderAtPosition({
                scrollPosition: position,
                style: { width: '600px', height: '400px', display: 'none' },
            });
            await waitForChanges();

            position.top = 100;
            root.style.display = '';

            await waitForPosition(scroller, saved);
        });

        it('still waits after being moved while hidden', async () => {
            const { root, scroller, waitForChanges } = await renderAtPosition({
                style: { width: '600px', height: '400px', display: 'none' },
            });
            await waitForChanges();

            const newParent = document.createElement('div');
            root.parentElement.append(newParent);
            newParent.append(root);
            await waitForChanges();
            root.style.display = '';

            await waitForPosition(scroller, saved);
        });

        it('stays at the top when a new page is chosen while it waits', async () => {
            const { root, scroller, positions, setProps, waitForChanges } =
                await renderAtPosition({
                    pageSize: 30,
                    style: {
                        width: '600px',
                        height: '400px',
                        display: 'none',
                    },
                });
            await waitForChanges();

            setProps({ page: 2 });
            await waitForChanges();
            root.style.display = '';
            await waitForChanges();
            expect(positionOf(scroller)).toEqual({ top: 0, left: 0 });

            scroller.scrollTop = 50;
            await waitForChanges();
            expect(positions).toEqual([{ top: 50, left: 0 }]);
        });

        it('stays at the top when a header is clicked before the first rows', async () => {
            const { root, scroller, positions, setProps, waitForChanges } =
                await renderAtPosition({ mode: 'remote', data: [] });
            await waitForChanges();

            clickHeader(root, 0);
            await waitForChanges();
            setProps({ data: rowsNumbering(60) });
            await waitForChanges();

            expect(positionOf(scroller)).toEqual({ top: 0, left: 0 });
            expect(positions).toEqual([{ top: 0, left: 0 }]);
        });

        it('stays at the top when a page button is clicked before the first rows', async () => {
            const { root, scroller, positions, setProps, waitForChanges } =
                await renderAtPosition({
                    mode: 'remote',
                    data: [],
                    pageSize: 30,
                    totalRows: 90,
                });
            await waitForChanges();

            clickPage(root, 2);
            await waitForChanges();
            setProps({ data: rowsNumbering(30) });
            await waitForChanges();

            expect(positionOf(scroller)).toEqual({ top: 0, left: 0 });
            expect(positions).toEqual([{ top: 0, left: 0 }]);
        });

        it('says where it is after it has asked for the new page', async () => {
            const atTop = { top: 0, left: 200 };
            const events: string[] = [];
            const { root, scroller, waitForChanges } = await renderAtPosition({
                mode: 'remote',
                data: rowsNumbering(30),
                pageSize: 30,
                totalRows: 90,
                scrollPosition: atTop,
                onChangePage: () => {
                    events.push('changePage');
                },
                onLoad: () => {
                    events.push('load');
                },
                onChangeScrollPosition: () => {
                    events.push('changeScrollPosition');
                },
            });
            await waitForPosition(scroller, atTop);
            await waitForChanges();
            events.length = 0;

            clickPage(root, 2);
            await waitForChanges();

            expect(events).toEqual([
                'changePage',
                'load',
                'changeScrollPosition',
            ]);
        });

        it('starts at the top when the given page no longer exists', async () => {
            const { scroller, positions, waitForChanges } =
                await renderAtPosition({ pageSize: 30, page: 5 });
            await waitForChanges();

            expect(positionOf(scroller)).toEqual({ top: 0, left: 0 });
            expect(positions).not.toContainEqual(saved);
        });

        it('goes to the top and says so when the page changes later', async () => {
            const { scroller, positions, setProps, waitForChanges } =
                await renderAtPosition({ pageSize: 30 });
            await waitForPosition(scroller, saved);
            await waitForChanges();

            setProps({ page: 2 });
            await waitForChanges();

            expect(positionOf(scroller)).toEqual({ top: 0, left: 200 });
            expect(positions).toEqual([saved, { top: 0, left: 200 }]);
        });

        it('goes to the top and says so once when the sorting changes later', async () => {
            const { root, scroller, positions, waitForChanges } =
                await renderAtPosition({ mode: 'remote' });
            await waitForPosition(scroller, saved);
            await waitForChanges();

            clickHeader(root, 4);
            await waitForChanges();

            expect(positions).toEqual([saved, { top: 0, left: 200 }]);
        });

        it('says where it is when the page changes and it is at the top already', async () => {
            const atTop = { top: 0, left: 200 };
            const { scroller, positions, setProps, waitForChanges } =
                await renderAtPosition({
                    pageSize: 30,
                    scrollPosition: atTop,
                });
            await waitForPosition(scroller, atTop);
            await waitForChanges();

            setProps({ page: 2 });
            await waitForChanges();

            expect(positions).toEqual([atTop, atTop]);
        });
    });
});
