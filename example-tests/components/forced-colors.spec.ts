import { expect, test } from '@playwright/test';

const cases = [
    {
        example: 'limel-example-button-basic',
        target: 'limel-button button',
    },
    {
        example: 'limel-example-shortcut-clickable',
        target: 'limel-shortcut a',
    },
    {
        example: 'limel-example-tab-bar-basic',
        target: 'limel-tab-bar [role="tab"]',
        indicator: 'span.content',
    },
];

for (const { example, target, indicator } of cases) {
    test(`${example} shows a keyboard outline in forced colors`, async ({
        page,
    }) => {
        await page.emulateMedia({ forcedColors: 'active' });
        await page.goto(`/#/debug/${example}`);
        const control = page.locator(target).first();
        const ring = indicator ? control.locator(indicator) : control;
        await expect(control).toBeVisible();
        await page.locator(example).evaluate((host) => {
            const before = document.createElement('button');
            host.before(before);
            before.focus();
        });

        await page.keyboard.press('Tab');
        await expect(control).toBeFocused();
        await expect(ring).toHaveCSS('outline-style', 'solid');
        await expect(ring).toHaveCSS('outline-width', '2px');

        await page.keyboard.press('Shift+Tab');
        await control.click();
        await expect(ring).toHaveCSS('outline-style', 'none');
    });
}
