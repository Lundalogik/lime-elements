/* eslint-disable no-undef */

const {
    decide,
    isBuildInput,
    isWatcherOutdated,
    REBUILD_TIMEOUT,
} = require('./test-spec-fast.cjs');

const SETUP_CHANGED = 100;
const BEFORE_SETUP_CHANGE = SETUP_CHANGED - 1;
const PROCESS_STARTED = 500;
const SAVED = 1000;
const BEFORE_SAVE = SAVED - 1;
const AFTER_SAVE = SAVED + 1;

const state = (overrides = {}) => ({
    stamp: {
        startTime: AFTER_SAVE,
        hasError: false,
        processStartTime: PROCESS_STARTED,
        sources: ['src/components/badge/badge.tsx'],
        watcher: { pid: 1, startTime: PROCESS_STARTED },
    },
    newestSource: 'src/components/badge/badge.tsx',
    newestSourceChange: SAVED,
    newestSetupChange: SETUP_CHANGED,
    hasLoader: true,
    isWatcherRunning: true,
    now: AFTER_SAVE + 1,
    ...overrides,
});

const stamp = (overrides) => ({ ...state().stamp, ...overrides });

describe('decide', () => {
    it('runs the tests when the build started after the last save', () => {
        expect(decide(state()).action).toBe('test');
    });

    it('runs the tests on a build that no watcher keeps current', () => {
        expect(decide(state({ isWatcherRunning: false })).action).toBe('test');
    });

    it('waits for the watcher when a source was saved after the build started', () => {
        const stale = state({ stamp: stamp({ startTime: BEFORE_SAVE }) });

        expect(decide(stale).action).toBe('wait');
    });

    it('waits when a source was saved at the moment the build started', () => {
        const stale = state({ stamp: stamp({ startTime: SAVED }) });

        expect(decide(stale).action).toBe('wait');
    });

    it('keeps waiting until the watcher has had its time to rebuild', () => {
        const stale = state({
            stamp: stamp({ startTime: BEFORE_SAVE }),
            now: SAVED + REBUILD_TIMEOUT - 1,
        });

        expect(decide(stale).action).toBe('wait');
    });

    it('builds when the watcher has not rebuilt in time after the save', () => {
        const stale = state({
            stamp: stamp({ startTime: BEFORE_SAVE }),
            now: SAVED + REBUILD_TIMEOUT,
        });

        expect(decide(stale).action).toBe('build');
    });

    it('builds when it has waited its time, although sources were saved again meanwhile', () => {
        const WAITING_SINCE = SAVED;
        const SAVED_AGAIN = WAITING_SINCE + REBUILD_TIMEOUT - 1;
        const stale = state({
            stamp: stamp({ startTime: BEFORE_SAVE }),
            newestSourceChange: SAVED_AGAIN,
            waitingSince: WAITING_SINCE,
            now: WAITING_SINCE + REBUILD_TIMEOUT,
        });

        expect(decide(stale).action).toBe('build');
    });

    it('builds when a source was saved after the build and no watcher runs', () => {
        const stale = state({
            stamp: stamp({ startTime: BEFORE_SAVE }),
            isWatcherRunning: false,
        });

        expect(decide(stale).action).toBe('build');
    });

    it('builds when the latest sources failed to build', () => {
        const failed = state({ stamp: stamp({ hasError: true }) });

        expect(decide(failed).action).toBe('build');
    });

    it('waits for the watcher when a source was saved after a failed build', () => {
        const failed = state({
            stamp: stamp({ startTime: BEFORE_SAVE, hasError: true }),
        });

        expect(decide(failed).action).toBe('wait');
    });

    it('builds when the build setup changed after the builder started', () => {
        const outdated = state({
            stamp: stamp({ processStartTime: BEFORE_SETUP_CHANGE }),
        });

        expect(decide(outdated).action).toBe('build');
    });

    it('builds, and does not wait, when the watcher started before the build setup changed', () => {
        const stale = state({
            stamp: stamp({
                startTime: BEFORE_SAVE,
                watcher: { pid: 1, startTime: BEFORE_SETUP_CHANGE },
            }),
        });

        expect(decide(stale).action).toBe('build');
    });

    it('builds when a source of the latest build is gone', () => {
        const moved = state({ missingSource: 'src/util/format.ts' });

        expect(decide(moved)).toEqual({
            action: 'build',
            reason: 'src/util/format.ts was built, and is gone',
        });
    });

    it('builds when no build has left a stamp', () => {
        expect(decide(state({ stamp: undefined })).action).toBe('build');
    });

    it.each(['startTime', 'processStartTime', 'hasError', 'sources'])(
        'builds when the stamp has no %s',
        (field) => {
            const incomplete = state({ stamp: stamp({ [field]: undefined }) });

            expect(decide(incomplete)).toEqual({
                action: 'build',
                reason: 'the build stamp is incomplete',
            });
        }
    );

    it('builds when the watcher of the stamp has no start time', () => {
        const incomplete = state({ stamp: stamp({ watcher: { pid: 1 } }) });

        expect(decide(incomplete).action).toBe('build');
    });

    it('runs the tests on a stamp that no watcher has written', () => {
        const oneOff = state({
            stamp: stamp({ watcher: undefined }),
            isWatcherRunning: false,
        });

        expect(decide(oneOff).action).toBe('test');
    });

    it('names the source that changed, and why it does not wait', () => {
        const stale = state({
            stamp: stamp({ startTime: BEFORE_SAVE }),
            isWatcherRunning: false,
        });

        expect(decide(stale).reason).toBe(
            'src/components/badge/badge.tsx changed after the latest build, and no watcher is running'
        );
    });

    it('says when the watcher has not rebuilt in time', () => {
        const stale = state({
            stamp: stamp({ startTime: BEFORE_SAVE }),
            now: SAVED + REBUILD_TIMEOUT,
        });

        expect(decide(stale).reason).toContain(
            'the watcher has not rebuilt within 30 s'
        );
    });

    it('tells to restart a watcher that started before the build setup changed', () => {
        const stale = state({
            stamp: stamp({
                startTime: BEFORE_SAVE,
                watcher: { pid: 1, startTime: BEFORE_SETUP_CHANGE },
            }),
        });

        expect(decide(stale).reason).toContain('Restart `npm start`');
    });

    it('tells to restart the watcher when the build setup changed after it made the latest build', () => {
        const outdated = state({
            stamp: stamp({
                processStartTime: BEFORE_SETUP_CHANGE,
                watcher: { pid: 1, startTime: BEFORE_SETUP_CHANGE },
            }),
        });

        expect(decide(outdated).reason).toContain('Restart `npm start`');
    });

    it('does not tell to restart when no watcher is running', () => {
        const outdated = state({
            stamp: stamp({ processStartTime: BEFORE_SETUP_CHANGE }),
            isWatcherRunning: false,
        });

        expect(decide(outdated).reason).not.toContain('Restart');
    });

    it('gives no reason when it runs the tests', () => {
        expect(decide(state())).toEqual({ action: 'test' });
    });

    it('builds when dist has no component loader', () => {
        expect(decide(state({ hasLoader: false })).action).toBe('build');
    });
});

describe('isWatcherOutdated', () => {
    it('is false for a watcher that started after the build setup changed', () => {
        expect(isWatcherOutdated(state())).toBe(false);
    });

    it('is true for a watcher that started before the build setup changed', () => {
        const outdated = state({
            stamp: stamp({
                watcher: { pid: 1, startTime: BEFORE_SETUP_CHANGE },
            }),
        });

        expect(isWatcherOutdated(outdated)).toBe(true);
    });

    it('is false when no watcher is running', () => {
        const stopped = state({
            stamp: stamp({
                watcher: { pid: 1, startTime: BEFORE_SETUP_CHANGE },
            }),
            isWatcherRunning: false,
        });

        expect(isWatcherOutdated(stopped)).toBe(false);
    });
});

describe('isBuildInput', () => {
    it.each([
        'components/badge/badge.tsx',
        'components/badge/badge.scss',
        'components/badge/examples/badge-number.tsx',
        'components/select/test/select.test-wrapper.tsx',
        'global/config.ts',
        'style/mixins.scss',
        String.raw`components\badge\badge.tsx`,
    ])('counts %s as a source of the build', (file) => {
        expect(isBuildInput(file)).toBe(true);
    });

    it.each([
        'components.d.ts',
        'components/badge/badge.spec.tsx',
        'components/badge/format.spec.ts',
        'components/badge/badge.e2e.tsx',
        'components/badge/readme.md',
        'components/popover-surface/__snapshots__/popover-surface.spec.tsx.snap',
        '__screenshots__/examples-smoke.e2e.ts/home.png',
        'components/.DS_Store',
        String.raw`components\badge\badge.spec.tsx`,
    ])('does not count %s as a source of the build', (file) => {
        expect(isBuildInput(file)).toBe(false);
    });
});
