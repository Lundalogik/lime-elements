/**
 * Contains a set of selected data objects with methods for adding and removing
 * items to the selection by referring to them by their index/position.
 * Maintains a memory of the last toggled item which can be used to select or
 * deselect a range of items between the last toggled item and a given item.
 */
export class Selection {
    private selectedItems: Set<any>;
    private lastToggledIndex: number;
    private range?: { anchor: number; end: number };

    /**
     * Creates an instance of the Selection class.
     * The provided function `getDataByIndex` is used to provide data for the
     * selected items when selection is toggled by using the item index,
     * which can be the row position in a table.
     *
     * @param getDataByIndex - A function that returns the data at the given index
     */
    constructor(private readonly getDataByIndex: (index: number) => any) {
        this.clear();
    }

    /**
     * @returns The size of the selection
     */
    get size(): number {
        return this.selectedItems.size;
    }

    /**
     * @returns The selected items
     */
    get items(): any[] {
        return [...this.selectedItems];
    }

    /**
     * @param items - The selected items
     */
    set items(items: any[]) {
        this.selectedItems = new Set(items);
        this.forgetRanges();
    }

    /**
     * Checks whether the given item exist in the selection
     *
     * @param data - The data to look up
     * @returns `true` if the given data exist in the selection, otherwise `false`
     */
    public has(data: any) {
        return this.selectedItems.has(data);
    }

    /**
     * Toggles the item at the given index in the selection
     *
     * @param index - The index of the item to toggle
     */
    public toggleSelection(index: number) {
        this.toggleRange(index, index);
    }

    /**
     * Toggles the items from the last toggled index to the given index in the selection.
     * The toggled items will be toggled as the item at the given index no matter
     * their current state in the selection.
     * Initially, when no last toggled index exist, this function behaves like
     * `toggleSelection`.
     *
     * @param index - The index of the item to toggle
     */
    public toggleSelectionFromLastIndex(index: number) {
        if (this.lastToggledIndex < 0) {
            this.toggleSelection(index);

            return;
        }

        this.toggleRange(this.lastToggledIndex, index);
    }

    /**
     * Moves the end of a range of selected items. The items from the anchor
     * to the old end are removed from the selection, and the items from the
     * anchor to the new end are added.
     *
     * @param anchor - The index where the range starts
     * @param oldEnd - The index where the range ended before
     * @param newEnd - The index where the range ends now
     */
    public moveRange(anchor: number, oldEnd: number, newEnd: number) {
        this.setRange(anchor, oldEnd, false);
        this.setRange(anchor, newEnd, true);
    }

    /**
     * Selects a range that grows or shrinks one end at a time, as with Shift
     * and the arrow keys. A call that starts where the last one ended
     * continues that range.
     *
     * @param from - The index where the end of the range is now
     * @param to - The index to move the end of the range to
     */
    public extendRange(from: number, to: number) {
        const anchor = this.range?.end === from ? this.range.anchor : from;
        this.moveRange(anchor, from, to);
        this.range = { anchor: anchor, end: to };
    }

    /**
     * Ends the range of `extendRange`, so that the next one starts anew
     */
    public endRange() {
        this.range = undefined;
    }

    /**
     * Forgets where the last range started, both for
     * `toggleSelectionFromLastIndex` and for `extendRange`. Use it when the items have got new
     * indexes.
     */
    public forgetRanges() {
        this.lastToggledIndex = -1;
        this.endRange();
    }

    /**
     * Clears the current selection and resets last toggled index
     */
    public clear() {
        this.selectedItems = new Set();
        this.forgetRanges();
    }

    private readonly toggleRange = (fromIndex: number, toIndex: number) => {
        this.endRange();
        const select = !this.selectedItems.has(this.getDataByIndex(toIndex));
        this.setRange(fromIndex, toIndex, select);
    };

    private setRange(fromIndex: number, toIndex: number, select: boolean) {
        const lowerBound = Math.min(fromIndex, toIndex);
        const upperBound = Math.max(fromIndex, toIndex);
        for (let index = lowerBound; index <= upperBound; index++) {
            const data = this.getDataByIndex(index);

            if (data === undefined || data === null) {
                continue;
            }

            const isSelected = this.selectedItems.has(data);

            if (isSelected === select) {
                continue;
            }

            if (select) {
                this.selectedItems.add(data);
            } else {
                this.selectedItems.delete(data);
            }
        }

        this.lastToggledIndex = toIndex;
    }
}
