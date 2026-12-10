// Runs the spec tests, and skips the build that `stencil-test` starts with
// when `dist/` already holds what is in `src/`.
//
// The spec tests load the components from `dist/`. A build made with
// `stencil.config.ts` leaves a stamp that says when it started, so `dist/`
// is current when no source has been saved since. That is the case right
// after `npm start` has rebuilt, and when the tests run a second time with
// no change in between.
//
// Usage: npm run test:spec:fast -- [arguments for vitest]

const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = __dirname;
const SOURCE_DIR = path.join(ROOT, 'src');
const STAMP_FILE = path.join(ROOT, '.stencil', 'build-stamp.json');
const LOADER_FILE = path.join(
    ROOT,
    'dist',
    'lime-elements',
    'lime-elements.esm.js'
);
const VITEST = path.join(ROOT, 'node_modules', 'vitest', 'vitest.mjs');
const STENCIL_TEST = path.join(
    ROOT,
    'node_modules',
    '@stencil',
    'vitest',
    'dist',
    'bin',
    'stencil-test.js'
);

const TEST_ENVIRONMENT = {
    NODE_ENV: 'test',
    STENCIL_PROD: '',
    STENCIL_SERVE: '',
    STENCIL_PORT: '',
};

const RESTART_HINT = 'Restart `npm start` to skip the build';

const REBUILD_TIMEOUT = 30_000;
const POLL_INTERVAL = 100;

const PROCESS_START_TOLERANCE = 5000;

const BUILD_SETUP_FILE =
    /^(package-lock\.json|stencil\..+\.ts|tsconfig.*\.json)$/;
const TEST_OUTPUT_DIRS = new Set(['__screenshots__', '__snapshots__']);
const GENERATED_BY_THE_BUILD = 'components.d.ts';
const NOT_BUILT = /\.(spec|e2e)\.tsx?$|\.(md|markdown|txt)$/;

/**
 * Whether a change to a file in `src/` changes what a build puts in `dist/`.
 *
 * @param file - path of the file, relative to `src/`.
 * @returns `false` for tests, their output, docs and generated types.
 */
function isBuildInput(file) {
    const segments = file.split(/[\\/]/);
    const name = segments.at(-1);

    return !(
        file === GENERATED_BY_THE_BUILD ||
        name.startsWith('.') ||
        NOT_BUILT.test(name) ||
        segments.some((segment) => TEST_OUTPUT_DIRS.has(segment))
    );
}

/**
 * Whether a watcher is running that started before the dependencies or
 * the build configuration changed. It keeps building with what it read
 * when it started.
 *
 * @param state - what is known about `dist/` and the sources.
 * @param state.stamp - the stamp of the latest build, if there is one.
 * @param state.newestSetupChange - when the dependencies or the build
 * configuration last changed.
 * @param state.isWatcherRunning - whether a build in watch mode is
 * running, and rebuilds when a source changes.
 * @returns `true` when the watcher has to be restarted.
 */
function isWatcherOutdated({ stamp, newestSetupChange, isWatcherRunning }) {
    return isWatcherRunning && stamp.watcher.startTime <= newestSetupChange;
}

/**
 * Whether a stamp read from disk holds everything `decide` compares. A
 * stamp from another version of the stamp writer may not.
 *
 * @param stamp - what `.stencil/build-stamp.json` holds, if anything.
 * @returns `false` when the stamp tells nothing reliable about `dist/`.
 */
function isValidStamp(stamp) {
    const { watcher } = stamp ?? {};

    return (
        Number.isFinite(stamp?.startTime) &&
        Number.isFinite(stamp.processStartTime) &&
        typeof stamp.hasError === 'boolean' &&
        Array.isArray(stamp.sources) &&
        (watcher === undefined ||
            (Number.isFinite(watcher?.pid) &&
                Number.isFinite(watcher.startTime)))
    );
}

function findReasonToBuild(state) {
    const { stamp, newestSetupChange } = state;
    if (stamp === undefined) {
        return 'no build has left a stamp';
    }

    if (!isValidStamp(stamp)) {
        return 'the build stamp is incomplete';
    }

    if (!state.hasLoader) {
        return 'dist/ has no component loader';
    }

    if (state.missingSource !== undefined) {
        return `${state.missingSource} was built, and is gone`;
    }

    if (stamp.processStartTime > newestSetupChange) {
        return;
    }

    const reason =
        'the dependencies or the build configuration changed after the latest build';

    return isWatcherOutdated(state) ? `${reason}. ${RESTART_HINT}` : reason;
}

function findReasonNotToWait(state) {
    const { now, newestSourceChange } = state;
    const changed = `${state.newestSource ?? 'a source'} changed after the latest build`;
    if (!state.isWatcherRunning) {
        return `${changed}, and no watcher is running`;
    }

    if (isWatcherOutdated(state)) {
        return (
            `${changed}, and the watcher started before the dependencies ` +
            `or the build configuration changed. ${RESTART_HINT}`
        );
    }

    const hasWaited =
        now - newestSourceChange >= REBUILD_TIMEOUT ||
        now - (state.waitingSince ?? now) >= REBUILD_TIMEOUT;
    if (hasWaited) {
        return `${changed}, and the watcher has not rebuilt within ${REBUILD_TIMEOUT / 1000} s`;
    }
}

/**
 * Decides how to run the tests.
 *
 * @param state - what is known about `dist/` and the sources.
 * @param state.stamp - the stamp of the latest build, if there is one.
 * @param state.newestSourceChange - when a source was last saved.
 * @param state.newestSource - the source that was saved last.
 * @param state.newestSetupChange - when the dependencies or the build
 * configuration last changed.
 * @param state.hasLoader - whether `dist/` holds the component loader.
 * @param state.missingSource - a source of the latest build that is gone,
 * if there is one.
 * @param state.isWatcherRunning - whether a build in watch mode is
 * running, and rebuilds when a source changes.
 * @param state.now - the current time.
 * @param state.waitingSince - when this run started to wait for the
 * watcher, if it has.
 * @returns the action: `test` when `dist/` is current, `wait` when a
 * running watcher is about to make it current, and `build` otherwise,
 * with the reason to build.
 */
function decide(state) {
    const build = (reason) => ({ action: 'build', reason });
    const reason = findReasonToBuild(state);
    if (reason) {
        return build(reason);
    }

    if (state.stamp.startTime <= state.newestSourceChange) {
        const reasonNotToWait = findReasonNotToWait(state);

        return reasonNotToWait ? build(reasonNotToWait) : { action: 'wait' };
    }

    return state.stamp.hasError
        ? build('the latest build failed')
        : { action: 'test' };
}

/**
 * When a file last changed. A file that is moved or copied into place
 * keeps its old modification time, and only its change time shows it.
 *
 * @param file - path of the file.
 * @returns the time in milliseconds, or 0 when the file is gone.
 */
function findLastChange(file) {
    const stats = fs.statSync(file, { throwIfNoEntry: false });

    return stats ? Math.max(stats.mtimeMs, stats.ctimeMs) : 0;
}

function findNewestSource() {
    let newest = { file: undefined, change: 0 };
    const entries = fs.readdirSync(SOURCE_DIR, {
        recursive: true,
        withFileTypes: true,
    });
    for (const entry of entries) {
        if (!entry.isFile()) {
            continue;
        }

        const file = path.join(entry.parentPath, entry.name);
        if (!isBuildInput(path.relative(SOURCE_DIR, file))) {
            continue;
        }

        const change = findLastChange(file);
        if (change > newest.change) {
            newest = { file: path.relative(ROOT, file), change };
        }
    }

    return newest;
}

function findNewestSetupChange() {
    const changes = fs
        .readdirSync(ROOT)
        .filter((file) => BUILD_SETUP_FILE.test(file))
        .map((file) => findLastChange(path.join(ROOT, file)));

    return Math.max(0, ...changes);
}

function readStamp() {
    try {
        return JSON.parse(fs.readFileSync(STAMP_FILE, 'utf8'));
    } catch {
        return;
    }
}

function findProcessStart(pid) {
    const result = spawnSync('/bin/ps', ['-o', 'lstart=', '-p', String(pid)], {
        encoding: 'utf8',
        env: { ...process.env, LC_ALL: 'C' },
    });
    const start = Date.parse(result.stdout ?? '');

    return Number.isNaN(start) ? undefined : start;
}

/**
 * Whether the watcher of the stamp is still running. Another process may
 * have been given its pid since, so the start times have to match too,
 * where the system can tell when a process started.
 *
 * @param watcher - the watcher of the stamp, if it has one.
 * @returns `true` when the watcher rebuilds what is saved.
 */
function isWatcherAlive(watcher) {
    if (!Number.isFinite(watcher?.pid)) {
        return false;
    }

    try {
        process.kill(watcher.pid, 0);
    } catch {
        return false;
    }

    const start = findProcessStart(watcher.pid);

    return (
        start === undefined ||
        Math.abs(start - watcher.startTime) < PROCESS_START_TOLERANCE
    );
}

function readState() {
    const stamp = readStamp();
    const newestSource = findNewestSource();
    const sources = Array.isArray(stamp?.sources) ? stamp.sources : [];

    return {
        stamp,
        newestSourceChange: newestSource.change,
        newestSource: newestSource.file,
        newestSetupChange: findNewestSetupChange(),
        hasLoader: fs.existsSync(LOADER_FILE),
        missingSource: sources.find(
            (file) => !fs.existsSync(path.join(ROOT, file))
        ),
        isWatcherRunning: isWatcherAlive(stamp?.watcher),
        now: Date.now(),
    };
}

function sleep(milliseconds) {
    const neverNotified = new Int32Array(new SharedArrayBuffer(4));
    Atomics.wait(neverNotified, 0, 0, milliseconds);
}

function run(script, args, environment = {}) {
    const result = spawnSync(process.execPath, [script, ...args], {
        cwd: ROOT,
        stdio: 'inherit',
        env: { ...process.env, ...environment },
    });

    return result.status ?? 1;
}

function waitForTheStamp(state) {
    const written = findLastChange(STAMP_FILE);
    const deadline =
        Math.min(state.waitingSince, state.newestSourceChange) +
        REBUILD_TIMEOUT;
    while (findLastChange(STAMP_FILE) === written && Date.now() < deadline) {
        sleep(POLL_INTERVAL);
    }
}

function main(args) {
    const waitingSince = Date.now();
    let state = { ...readState(), waitingSince };
    let decision = decide(state);
    if (decision.action === 'wait') {
        console.log('Waiting for the watcher to rebuild…');
    }

    while (decision.action === 'wait') {
        waitForTheStamp(state);
        state = { ...readState(), waitingSince };
        decision = decide(state);
    }

    if (decision.action === 'test') {
        console.log('dist/ is current: running the specs without a build.');

        return run(
            VITEST,
            ['run', '--project', 'spec', ...args],
            TEST_ENVIRONMENT
        );
    }

    console.log(`Building before the specs run: ${decision.reason}.`);

    return run(STENCIL_TEST, ['--project', 'spec', ...args]);
}

if (require.main === module) {
    process.exitCode = main(process.argv.slice(2));
}

module.exports = {
    decide,
    isBuildInput,
    isWatcherOutdated,
    REBUILD_TIMEOUT,
};
