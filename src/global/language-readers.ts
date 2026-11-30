const FIRST_SWEEP_AT = 64;

/**
 * Keeps track of the components that read the default language while they
 * render, so that they can be rendered again when it changes.
 *
 * Components are held weakly. The record of a destroyed component is removed
 * when the language changes, and also whenever the number of records has
 * doubled since the last time, so a page that lives for a long time and never
 * changes its language does not accumulate them.
 *
 * @private
 */
export class LanguageReaders {
    private readonly readers = new Set<WeakRef<object>>();
    private readonly known = new WeakSet<object>();
    private sweepAt = FIRST_SWEEP_AT;

    constructor(private readonly render: (component: object) => void) {}

    public get size(): number {
        return this.readers.size;
    }

    public remember(component: object | undefined) {
        if (!component || this.known.has(component)) {
            return;
        }

        this.known.add(component);
        this.readers.add(new WeakRef(component));

        this.sweepWhenDue();
    }

    public renderAll() {
        for (const reader of this.readers) {
            const component = reader.deref();
            if (component) {
                this.render(component);
            } else {
                this.readers.delete(reader);
            }
        }
    }

    private sweepWhenDue() {
        if (this.readers.size < this.sweepAt) {
            return;
        }

        this.forgetDestroyed();
        this.sweepAt = Math.max(FIRST_SWEEP_AT, this.readers.size * 2);
    }

    private forgetDestroyed() {
        for (const reader of this.readers) {
            if (!reader.deref()) {
                this.readers.delete(reader);
            }
        }
    }
}
