import {
    Component,
    h,
    Prop,
    Element,
    EventEmitter,
    Event,
    Watch,
} from '@stencil/core';
import { Tab, TabReorderEvent } from './tab.types';
import { isEqual, difference } from 'lodash-es';
import { getTabReorder, setActiveTab } from './tabs';
import { getIconColor, getIconName } from '../icon/get-icon-props';
import { getBadgeProps, hasBadge } from '../badge/get-badge-props';
import {
    findNavigationTarget,
    findTabStop,
    isNavigationKey,
    NavigationOptions,
    NO_NAVIGATION_TARGET,
} from '../../util/keyboard-navigation';
import { DragToReorder, ReorderEvent } from '../../util/drag-to-reorder';

/**
 * Tabs are great to organize information hierarchically in the interface and divide it into distinct categories. Using tabs, you can create groups of content that are related and at the same level in the hierarchy.
 * :::warning
 * Tab bars should be strictly used for navigation at the top levels.
 * They should never be used to perform actions, or navigate away from the view which contains them.
 * :::
 * An exception for using tab bars in a high level of hierarchy is their usage in modals. This is because modals are perceived as a separate place and not a part of the current context. Therefore you can use tab bars in a modal to group and organize its content.
 * A tab bar can contain an unlimited number of tabs. However, depending on the device width and width of the tabs, the number of tabs that are visible at the same time will vary. When there is limited horizontal space, the component shows a left-arrow and/or right-arrow button, which scrolls and reveals the additional tabs. The tab bar can also be swiped left and right on a touch-device. A vertical tab bar does the same, upwards and downwards.
 * The arrows are only a shortcut for people who use a mouse or a touch screen. Screen readers do not announce them, and the Tab key skips them. People who use a keyboard or a screen reader move between the tabs, and the tab bar keeps the selected tab in view.
 * The left and right arrow keys move to the previous and the next tab, and select it. In a vertical tab bar, the up and down arrow keys do that instead. Home and End move to the first and the last tab. Moving past the last tab continues at the first one, and the other way around. The Tab key moves on to what comes after the tab bar, and moving back with Shift and Tab lands on the selected tab, or on the first tab when none is selected.
 * Set `allowTabReorder` to let the user drag the tabs into the order they want. Every tab then gets a drag handle, and the tab bar emits `reorderTab` when the user drops a tab in a new place. The tab bar does not change `tabs` itself, so the component that uses it decides the new order, and can save it for the user. A tab that the component does not move, stays where it was. The tabs can be reordered with a mouse and a touch screen, but not yet with the keyboard.
 * :::tip Other things to consider
 * Never divide the content of a tab using a nested tab bar.
 * Never place two tab bars within the same screen.
 * Never use background color for icons in tabs.
 * Avoid having long labels for tabs.
 * A tab will never be removed or get disabled, even if there is no content under it.
 * :::
 *
 * @exampleComponent limel-example-tab-bar-basic
 * @exampleComponent limel-example-tab-bar-badges
 * @exampleComponent limel-example-tab-bar-with-dynamic-tab-width
 * @exampleComponent limel-example-tab-bar-with-equal-tab-width
 * @exampleComponent limel-example-tab-bar-vertical
 * @exampleComponent limel-example-tab-bar-tab-width
 * @exampleComponent limel-example-tab-bar-reorder
 * @exampleComponent limel-example-tab-bar-reorder-vertical
 */
@Component({
    tag: 'limel-tab-bar',
    styleUrl: 'tab-bar.scss',
    shadow: true,
})
export class TabBar {
    /**
     * List of tabs to display
     */
    @Prop({ mutable: true })
    public tabs: Tab[] = [];

    /**
     * Whether the tabs are laid out in a row, above the content they belong
     * to, or in a column, next to it.
     */
    @Prop({ reflect: true })
    public orientation: 'horizontal' | 'vertical' = 'horizontal';

    /**
     * Set to `true` to let the user reorder the tabs by dragging them. Listen
     * for `reorderTab` and give the tab bar the tabs in their new order.
     */
    @Prop({ reflect: true })
    public allowTabReorder: boolean = false;

    /**
     * Emitted when a tab has been changed
     */
    @Event()
    private changeTab: EventEmitter<Tab>;

    /**
     * Emitted when the user has dragged a tab to a new place. The tab bar does
     * not change `tabs` itself. The tab stays where it was until `tabs` is set
     * to the tabs in their new order.
     */
    @Event()
    private reorderTab: EventEmitter<TabReorderEvent>;

    @Element()
    private host: HTMLLimelTabBarElement;

    private revealedTabId?: Tab['id'];
    private hasLoaded = false;
    private isLaidOutAgain = false;
    private tabIdsAfterReorder?: Array<Tab['id']>;
    private dragToReorder?: DragToReorder;
    private renderedTabs: Tab[] = [];
    private tabWithFocus?: { id: Tab['id']; button: HTMLElement };

    constructor() {
        this.handleKeyDown = this.handleKeyDown.bind(this);
    }

    public async connectedCallback() {
        // Connecting after the first render means that the bar was moved, which
        // resets how far it is scrolled.
        if (!this.hasLoaded) {
            return;
        }

        this.revealedTabId = undefined;
        this.setUpReordering();
        await this.revealActiveTab('auto');
    }

    public disconnectedCallback() {
        this.dragToReorder?.teardown();
    }

    public componentDidLoad() {
        this.hasLoaded = true;
        this.triggerIconColorWarning();
    }

    public componentWillRender() {
        const index = this.getTabElements().indexOf(
            this.host.shadowRoot.activeElement as HTMLElement
        );
        this.tabWithFocus =
            index === -1
                ? undefined
                : {
                      id: this.renderedTabs[index]?.id,
                      button: this.getTabElements()[index],
                  };
    }

    public async componentDidRender() {
        this.restoreFocus();
        this.renderedTabs = this.tabs;
        this.setUpReordering();
        const isLaidOutAgain = this.isLaidOutAgain;
        this.isLaidOutAgain = false;
        await this.revealActiveTab(
            !this.hasLoaded || isLaidOutAgain ? 'auto' : undefined,
            isLaidOutAgain
        );
    }

    public render() {
        const tabStop = findTabStop(
            this.tabs,
            this.tabs.findIndex((tab) => tab.active),
            this.getNavigationOptions()
        );

        return (
            <div
                role="tablist"
                aria-orientation={this.getOrientation()}
                onKeyDown={this.handleKeyDown}
            >
                <limel-scroller orientation={this.getOrientation()}>
                    {this.tabs.map((tab, index) =>
                        this.renderTabOrMovableTab(
                            tab,
                            index,
                            index === tabStop
                        )
                    )}
                </limel-scroller>
            </div>
        );
    }

    @Watch('tabs')
    protected tabsChanged(newTabs: Tab[] = [], oldTabs: Tab[] = []) {
        const newIds = newTabs.map((tab) => tab.id);
        const oldIds = oldTabs.map((tab) => tab.id);

        if (isEqual(newIds, oldIds)) {
            return;
        }

        const idsAfterReorder = this.tabIdsAfterReorder;
        this.tabIdsAfterReorder = undefined;

        if (isEqual(newIds, idsAfterReorder)) {
            return;
        }

        this.revealedTabId = undefined;
    }

    @Watch('orientation')
    protected orientationChanged() {
        this.revealedTabId = undefined;
        this.isLaidOutAgain = true;
    }

    private getOrientation(): 'horizontal' | 'vertical' {
        return this.orientation === 'vertical' ? 'vertical' : 'horizontal';
    }

    private getNavigationOptions(): NavigationOptions<Tab> {
        return { orientation: this.getOrientation(), wrap: true };
    }

    private restoreFocus() {
        const tabWithFocus = this.tabWithFocus;
        this.tabWithFocus = undefined;
        if (!tabWithFocus || tabWithFocus.button.isConnected) {
            return;
        }

        const index = this.tabs.findIndex((tab) => tab.id === tabWithFocus.id);
        this.getTabElements()[index]?.focus();
    }

    private getTabElements(): HTMLElement[] {
        return [
            ...this.host.shadowRoot.querySelectorAll<HTMLElement>(
                'button[role="tab"]'
            ),
        ];
    }

    private canReorderTabs(): boolean {
        return this.allowTabReorder && this.tabs.length > 1;
    }

    private setUpReordering() {
        if (!this.canReorderTabs()) {
            this.dragToReorder?.teardown();

            return;
        }

        const scroller = this.host.shadowRoot.querySelector('limel-scroller');
        if (!scroller) {
            return;
        }

        this.dragToReorder ??= new DragToReorder({
            draggable: '[data-reorder-id]',
            revertDrop: true,
            onReorder: this.handleReorder,
        });
        this.dragToReorder.setup(scroller, this.getOrientation());
    }

    private readonly handleReorder = (event: ReorderEvent) => {
        const reorder = getTabReorder(this.tabs, event);
        if (!reorder) {
            return;
        }

        const ids = this.tabs.map(({ id }) => id);
        ids.splice(reorder.toIndex, 0, ...ids.splice(reorder.fromIndex, 1));
        this.tabIdsAfterReorder = ids;
        this.reorderTab.emit(reorder);
    };

    /**
     * A tab that is activated by the user receives focus, and the scroller
     * reveals what receives focus. This is for a tab that becomes active
     * without it, or that keeps it while the bar is laid out again.
     *
     * @param behavior - `auto` to jump to the tab. Leave it out to let the
     * scroller glide there.
     * @param evenWithFocus - reveal the tab also when it has focus
     */
    private async revealActiveTab(
        behavior?: ScrollBehavior,
        evenWithFocus = false
    ) {
        const index = this.tabs.findIndex((tab) => tab.active);
        if (index === -1) {
            this.revealedTabId = undefined;

            return;
        }

        if (this.tabs[index].id === this.revealedTabId) {
            return;
        }

        this.revealedTabId = this.tabs[index].id;
        const element = this.getTabElements()[index];
        const scroller = this.host.shadowRoot.querySelector('limel-scroller');
        if (!element || !scroller) {
            return;
        }

        if (element.matches(':focus') && !evenWithFocus) {
            return;
        }

        await scroller.componentOnReady();
        await scroller.reveal(element, behavior);
    }

    private handleKeyDown(event: KeyboardEvent) {
        const options = this.getNavigationOptions();
        if (!isNavigationKey(event, options)) {
            return;
        }

        const current = this.getTabElements().indexOf(
            event.target as HTMLElement
        );
        if (current === -1) {
            return;
        }

        event.preventDefault();
        this.activateTab(
            findNavigationTarget(this.tabs, event.key, current, options)
        );
    }

    private activateTab(index: number) {
        if (index === NO_NAVIGATION_TARGET) {
            return;
        }

        // Not every browser focuses a button that is clicked, and a key can
        // lead to the selected tab from another tab that has focus.
        this.getTabElements()[index].focus();

        if (index === this.tabs.findIndex((tab) => tab.active)) {
            return;
        }

        const newTabs = setActiveTab(this.tabs, index);
        const changedTabs = difference(newTabs, this.tabs).sort(
            this.sortByInactive
        );
        for (const tab of changedTabs) {
            this.changeTab.emit(tab);
        }

        this.tabs = newTabs;
    }

    private sortByInactive(a: Tab, b: Tab) {
        return Number(a.active) - Number(b.active);
    }

    private renderIcon(tab: Tab) {
        if (!tab.icon) {
            return;
        }

        const name = getIconName(tab.icon);

        const color = getIconColor(tab.icon, tab.iconColor);
        const style = { color: '' };

        if (color) {
            style.color = color;
        }

        return (
            <limel-icon
                name={name}
                style={style}
                size="small"
                aria-hidden="true"
            />
        );
    }

    private renderTabOrMovableTab(tab: Tab, index: number, isTabStop: boolean) {
        if (!this.canReorderTabs()) {
            return this.renderTab(tab, index, isTabStop);
        }

        return (
            <div key={tab.id} role="presentation" data-reorder-id={tab.id}>
                {this.renderTab(tab, index, isTabStop)}
                <limel-drag-handle
                    aria-hidden="true"
                    dragDirection={this.getOrientation()}
                    tooltipOpenDirection={
                        this.getOrientation() === 'vertical'
                            ? 'right'
                            : 'bottom'
                    }
                />
            </div>
        );
    }

    private renderTab(tab: Tab, index: number, isTabStop: boolean) {
        return (
            <button
                key={tab.id}
                role="tab"
                aria-selected={tab.active ? 'true' : 'false'}
                tabindex={isTabStop ? 0 : -1}
                onClick={() => this.activateTab(index)}
            >
                <span class="content">
                    {this.renderIcon(tab)}
                    <span class="text">{tab.text}</span>
                    {hasBadge(tab.badge) ? (
                        <limel-badge {...getBadgeProps(tab.badge)} />
                    ) : (
                        ''
                    )}
                </span>
            </button>
        );
    }

    private triggerIconColorWarning() {
        if (this.tabs.some((tab) => tab.iconColor)) {
            console.warn(
                "The `iconColor` prop is deprecated now! Use the new `Icon` interface and instead of `iconColor: 'color-name'` write `icon {name: 'icon-name', color: 'color-name'}`."
            );
        }
    }
}
