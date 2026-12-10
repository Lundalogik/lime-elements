import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import {
    CompilerBuildResults,
    CompilerCtx,
    OutputTargetCustom,
} from '@stencil/core/internal';

export interface BuildStamp {
    /**
     * When the latest build started, in milliseconds since the epoch.
     * Sources saved before this moment are part of the build.
     */
    startTime: number;

    /**
     * `true` when the latest build failed, and `dist/` therefore still
     * holds the output of an earlier build.
     */
    hasError: boolean;

    /**
     * When the process that made the latest build started. It read the
     * Stencil config and resolved the dependencies after this moment.
     */
    processStartTime: number;

    /**
     * The script sources of the latest successful build, relative to the
     * root. When one of them is gone, `dist/` holds code that `src/` no
     * longer does.
     */
    sources: string[];

    /**
     * The latest process that built in watch mode. While it runs, it
     * rebuilds when a source changes.
     */
    watcher?: {
        pid: number;
        startTime: number;
    };
}

function readStamp(file: string): BuildStamp | undefined {
    try {
        return JSON.parse(readFileSync(file, 'utf8'));
    } catch {
        return undefined;
    }
}

/**
 * Writes `.stencil/build-stamp.json` each time a build has finished, with
 * the time that build started.
 *
 * `test-spec-fast.cjs` compares it to the newest source, to tell whether
 * `dist/` already holds what is in `src/`.
 *
 * @returns an output target to add to a Stencil config.
 */
export function buildStamp(): OutputTargetCustom {
    const startTimes = new Map<number, number>();
    const processStartTime = Date.now() - Math.round(process.uptime() * 1000);
    let sources: string[] = [];
    let isListening = false;

    return {
        type: 'custom',
        name: 'build-stamp',
        generator: async (config, compilerCtx, buildCtx) => {
            const file = path.join(
                config.rootDir,
                '.stencil',
                'build-stamp.json'
            );
            const writeStamp = (results: CompilerBuildResults) => {
                const stamp: BuildStamp = {
                    startTime:
                        startTimes.get(results.buildId) ??
                        Date.now() - results.duration,
                    hasError: results.hasError,
                    processStartTime,
                    sources,
                    watcher: config.watch
                        ? { pid: process.pid, startTime: processStartTime }
                        : readStamp(file)?.watcher,
                };
                startTimes.clear();
                mkdirSync(path.dirname(file), { recursive: true });
                writeFileSync(file, JSON.stringify(stamp));
            };

            try {
                startTimes.set(buildCtx.buildId, buildCtx.startTime);
                sources = findSources(config.rootDir, compilerCtx);
                if (isListening) {
                    return;
                }

                isListening = true;
                compilerCtx.events.on('buildFinish', (results) => {
                    try {
                        writeStamp(results);
                    } catch (error) {
                        config.logger.warn(`No build stamp: ${error}`);
                    }
                });
            } catch (error) {
                config.logger.warn(`No build stamp: ${error}`);
            }
        },
    };
}

function findSources(rootDir: string, compilerCtx: CompilerCtx): string[] {
    const sourceDir = path.join(rootDir, 'src') + path.sep;
    const files = [...compilerCtx.moduleMap.keys()];

    return files
        .map((file) => path.normalize(file))
        .filter((file) => file.startsWith(sourceDir))
        .map((file) => path.relative(rootDir, file));
}
