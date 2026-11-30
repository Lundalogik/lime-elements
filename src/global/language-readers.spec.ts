import { LanguageReaders } from './language-readers';

describe('LanguageReaders', () => {
    const lost = new WeakSet<object>();

    class FakeWeakRef {
        constructor(private readonly target: object) {}

        public deref() {
            return lost.has(this.target) ? undefined : this.target;
        }
    }

    beforeEach(() => {
        vi.stubGlobal('WeakRef', FakeWeakRef);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('renders each component it was given, once', () => {
        const render = vi.fn();
        const readers = new LanguageReaders(render);
        const first = {};
        const second = {};

        readers.remember(first);
        readers.remember(first);
        readers.remember(second);
        readers.remember(undefined);
        readers.renderAll();

        expect(render).toHaveBeenCalledTimes(2);
        expect(render).toHaveBeenCalledWith(first);
        expect(render).toHaveBeenCalledWith(second);
    });

    it('forgets destroyed components when it renders them again', () => {
        const readers = new LanguageReaders(vi.fn());
        const destroyed = {};

        readers.remember(destroyed);
        readers.remember({});
        lost.add(destroyed);
        readers.renderAll();

        expect(readers.size).toBe(1);
    });

    it('forgets destroyed components without waiting for a language change', () => {
        const readers = new LanguageReaders(vi.fn());
        const destroyed = Array.from({ length: 63 }, () => ({}));

        for (const component of destroyed) {
            readers.remember(component);
            lost.add(component);
        }

        readers.remember({});

        expect(readers.size).toBe(1);
    });

    it('does not sweep again until the records have doubled', () => {
        const readers = new LanguageReaders(vi.fn());
        const alive = Array.from({ length: 64 }, () => ({}));

        for (const component of alive) {
            readers.remember(component);
        }

        const destroyed = Array.from({ length: 10 }, () => ({}));
        for (const component of destroyed) {
            lost.add(component);
            readers.remember(component);
        }

        expect(readers.size).toBe(74);
    });
});
