import { defineVitestConfig } from '@stencil/vitest/config';
import { playwright } from '@vitest/browser-playwright';

export default defineVitestConfig({
    stencilConfig: './stencil.config.ts',
    test: {
        projects: [
            {
                test: {
                    name: 'spec',
                    globals: true,
                    include: ['src/**/*.spec.{ts,tsx}'],
                    environment: 'stencil',
                    setupFiles: ['./vitest-setup.ts'],
                },
            },
            {
                // Plain Node tests for the repo's build/CI scripts (no
                // Stencil component environment, no browser).
                test: {
                    name: 'scripts',
                    globals: true,
                    include: ['*.spec.cjs'],
                    environment: 'node',
                },
            },
            {
                test: {
                    name: 'e2e',
                    globals: true,
                    include: ['src/**/*.e2e.{ts,tsx}'],
                    setupFiles: ['./vitest-setup-browser.ts'],
                    browser: {
                        enabled: true,
                        provider: playwright({
                            launchOptions: {
                                ignoreDefaultArgs: ['--hide-scrollbars'],
                            },
                        }),
                        headless: true,
                        instances: [{ browser: 'chromium' }],
                    },
                },
            },
        ],
    },
});
