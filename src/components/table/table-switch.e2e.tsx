import { render, h } from '@stencil/vitest';
import { Column } from './table.types';

describe('limel-table and the useNewLimelTable switch', () => {
    const columns: Column[] = [
        { field: 'name', title: 'Name' },
        { field: 'age', title: 'Age' },
    ];
    const data = [
        { id: 1, name: 'Cid', age: 30 },
        { id: 2, name: 'Ann', age: 4 },
        { id: 3, name: 'Bob', age: 120 },
    ];

    const nextFrame = () =>
        new Promise((resolve) => requestAnimationFrame(resolve));

    const setSwitch = async (value: boolean) => {
        const config = await render(
            <limel-config
                config={{ featureSwitches: { useNewLimelTable: value } }}
            ></limel-config>
        );
        await config.waitForChanges();
    };

    async function renderTable(props: Record<string, any> = {}) {
        const result = await render(
            <limel-table data={data} columns={columns} {...props}></limel-table>
        );
        Object.assign(result.root.style, { width: '600px', height: '400px' });
        const waitForChanges = async () => {
            for (let round = 0; round < 4; round++) {
                await result.waitForChanges();
                await nextFrame();
            }
        };
        await waitForChanges();

        return { ...result, waitForChanges: waitForChanges };
    }

    const getNewTable = (root: HTMLElement) =>
        root.shadowRoot.querySelector<HTMLLimelTableNextElement>(
            'limel-table-next'
        );

    const hasTabulator = (root: HTMLElement) =>
        !!root.shadowRoot.querySelector('#tabulator-table, .tabulator');

    describe('when the switch is off', () => {
        it('draws the Tabulator table', async () => {
            const { root } = await renderTable();

            await vi.waitFor(() => {
                expect(
                    root.shadowRoot.querySelector('.tabulator-row')
                ).not.toBeNull();
            });
            expect(getNewTable(root)).toBeNull();
        });
    });

    describe('when the switch is on', () => {
        beforeAll(async () => {
            await setSwitch(true);
        });

        afterAll(async () => {
            await setSwitch(false);
        });

        it('draws limel-table-next and does not start Tabulator', async () => {
            const { root } = await renderTable({ selectable: true });

            expect(getNewTable(root)).not.toBeNull();
            expect(
                getNewTable(root).shadowRoot.querySelectorAll('tbody tr')
            ).toHaveLength(3);
            expect(hasTabulator(root)).toBe(false);
        });

        it('does not start Tabulator when `selectable` or `movableRows` changes', async () => {
            const { root, waitForChanges } = await renderTable();

            root.selectable = true;
            root.movableRows = true;
            await waitForChanges();
            root.selectable = false;
            root.movableRows = false;
            await waitForChanges();

            expect(hasTabulator(root)).toBe(false);
        });

        it('passes every prop on to the new table', async () => {
            const props = {
                data: data,
                columns: columns,
                mode: 'remote',
                layout: 'lowDensity',
                pageSize: 2,
                totalRows: 3,
                sorting: [{ column: columns[1], direction: 'ASC' }],
                activeRow: data[1],
                movableColumns: true,
                movableRows: false,
                sortableColumns: false,
                loading: true,
                page: 2,
                emptyMessage: 'Nothing here',
                aggregates: [{ field: 'age', value: 154 }],
                selectable: true,
                selection: [data[0]],
                language: 'sv',
                paginationLocation: 'top',
            };
            const { root } = await renderTable(props);
            const newTable = getNewTable(root);

            for (const [name, value] of Object.entries(props)) {
                expect(newTable[name], name).toBe(value);
            }
        });

        it('emits events from limel-table itself, once each', async () => {
            const targets: EventTarget[] = [];
            const { root, waitForChanges } = await renderTable();
            const listener = (event: Event) => {
                targets.push(event.target);
            };
            document.addEventListener('activate', listener);

            getNewTable(root)
                .shadowRoot.querySelectorAll<HTMLElement>('tbody tr')[1]
                .click();
            await waitForChanges();
            document.removeEventListener('activate', listener);

            expect(targets).toEqual([root]);
            expect(root.activeRow).toBe(data[1]);
        });

        it('gives classes set on limel-table to the new table', async () => {
            const { root, waitForChanges } = await renderTable();

            root.classList.add('has-interactive-rows');
            await waitForChanges();

            expect(getNewTable(root).classList).toContain(
                'has-interactive-rows'
            );
        });

        it('puts the classes the new table sets on itself on limel-table', async () => {
            const { root, waitForChanges } = await renderTable({
                pageSize: 2,
            });

            expect(root.classList).toContain('has-pagination');

            root.pageSize = 10;
            await waitForChanges();

            expect(root.classList).not.toContain('has-pagination');
        });

        it('keeps the classes of the new table when the class attribute of limel-table is replaced', async () => {
            const { root, waitForChanges } = await renderTable({
                pageSize: 2,
            });

            root.setAttribute('class', 'has-interactive-rows');
            await waitForChanges();

            expect(root.classList).toContain('has-pagination');
            expect(getNewTable(root).classList).toContain('has-pagination');
            expect(getNewTable(root).classList).toContain(
                'has-interactive-rows'
            );
        });

        it('keeps the low density of the `layout` when a consumer removes its own `has-low-density`', async () => {
            const { root, waitForChanges } = await renderTable({
                layout: 'lowDensity',
            });

            root.classList.add('has-low-density');
            await waitForChanges();
            root.classList.remove('has-low-density');
            await waitForChanges();

            expect(getNewTable(root).classList).toContain('has-low-density');
            expect(root.classList).toContain('has-low-density');
        });

        it('lets colours set on limel-table reach the new table', async () => {
            const { root, waitForChanges } = await renderTable();

            root.style.setProperty(
                '--table-header-background-color',
                '255, 0, 0'
            );
            await waitForChanges();
            const header = getNewTable(root).shadowRoot.querySelector('th');

            expect(getComputedStyle(header).backgroundColor).toMatch(
                /^rgba?\(255, 0, 0(, 1)?\)$/
            );
        });

        it('scrolls its rows when a consumer sets `display: block` and a height', async () => {
            const { root, waitForChanges } = await renderTable({
                data: Array.from({ length: 40 }, (_, index) => ({
                    id: index + 1,
                    name: `Row ${index + 1}`,
                    age: index,
                })),
            });

            Object.assign(root.style, { display: 'block', height: '300px' });
            await waitForChanges();
            const newTable = getNewTable(root);
            const scrollContainer =
                newTable.shadowRoot.querySelector('table').parentElement;

            expect(newTable.getBoundingClientRect().height).toBe(300);
            expect(scrollContainer.scrollHeight).toBeGreaterThan(
                scrollContainer.clientHeight
            );
        });

        it('keeps copying the classes of the new table after it is moved', async () => {
            const { root, waitForChanges } = await renderTable({
                pageSize: 2,
            });
            const parent = root.parentElement;

            root.remove();
            parent.append(root);
            await waitForChanges();
            root.pageSize = 10;
            await waitForChanges();

            expect(root.classList).not.toContain('has-pagination');
        });

        it('logs no error from the Tabulator table when props change', async () => {
            const consoleError = vi.spyOn(console, 'error');
            const { root, waitForChanges } = await renderTable({
                mode: 'remote',
                totalRows: 3,
                pageSize: 2,
            });

            root.data = null;
            root.columns = null;
            root.totalRows = 10;
            root.pageSize = 5;
            root.page = 2;
            root.activeRow = data[0];
            root.aggregates = [{ field: 'age', value: 1 }];
            root.selection = [data[0]];
            root.sorting = [{ column: columns[0], direction: 'ASC' }];
            await waitForChanges();

            expect(consoleError).not.toHaveBeenCalled();
            consoleError.mockRestore();
        });

        it('keeps drawing the table it started with when the switch changes', async () => {
            const { root, waitForChanges } = await renderTable();
            const newTable = getNewTable(root);

            await setSwitch(false);
            root.data = [...data];
            await waitForChanges();

            expect(getNewTable(root)).toBe(newTable);
            expect(hasTabulator(root)).toBe(false);

            const { root: tableCreatedWhileOff } = await renderTable();
            await setSwitch(true);

            expect(getNewTable(tableCreatedWhileOff)).toBeNull();
        });

        it('keeps its active row when a component in a cell emits its own `activate`', async () => {
            const { root, waitForChanges } = await renderTable({
                activeRow: data[1],
            });

            getNewTable(root)
                .shadowRoot.querySelector('td')
                .dispatchEvent(
                    new CustomEvent('activate', {
                        detail: { id: 99 },
                        bubbles: true,
                        composed: true,
                    })
                );
            await waitForChanges();

            expect(root.activeRow).toBe(data[1]);
        });
    });
});
