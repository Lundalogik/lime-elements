import { render, h } from '@stencil/vitest';
import { getAccessibleNames } from '../../util/test/accessibility-tree';
import { Badge } from '../../global/shared-types/badge.types';
import { Tab } from '../tab-bar/tab.types';

const badge: Badge = { label: 1234, description: 'unread emails' };

async function renderAndWait(element: ReturnType<typeof h>) {
    const result = await render(element);
    await result.waitForChanges();

    return result;
}

describe('a component that shows a limel-badge', () => {
    describe('limel-tab-bar', () => {
        const tabs = (value: Tab['badge']) => [
            { id: 1, text: 'Inbox', active: true, badge: value },
        ];

        it('reads the description as a part of the name of the tab', async () => {
            await renderAndWait(<limel-tab-bar tabs={tabs(badge)} />);

            expect(await getAccessibleNames('tab')).toEqual([
                'Inbox 1234 unread emails',
            ]);
        });

        it('shows a badge that is a number as before', async () => {
            await renderAndWait(<limel-tab-bar tabs={tabs(5)} />);

            expect(await getAccessibleNames('tab')).toEqual(['Inbox 5']);
        });

        it('shows no badge for a count of zero, also when it is a Badge', async () => {
            const { root } = await renderAndWait(
                <limel-tab-bar
                    tabs={tabs({ label: 0, description: 'unread emails' })}
                />
            );

            expect(root.shadowRoot.querySelector('limel-badge')).toBeNull();
        });
    });
});
