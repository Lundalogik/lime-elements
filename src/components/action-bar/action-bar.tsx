import {
    Component,
    Event,
    EventEmitter,
    h,
    Host,
    Prop,
    State,
    Element,
} from '@stencil/core';
import { ListSeparator } from '../list-item/list-item.types';
import { MenuItem, OpenDirection } from '../menu/menu.types';
import { ActionBarItem } from './action-bar.types';
import { Languages } from './../date-picker/date.types';
import translate from './../../global/translations';
import { isItem } from './is-item';

/**
 * An action bar is a user interface element commonly found in software applications and websites.
 * It typically appears at the top of the screen or within a specific section
 * and serves as a centralized hub for accessing various actions and commands
 * relevant to the current context or page.
 *
 * The action bar often contains a set of clickable icons or buttons (icons + labels)
 * that represent specific actions, such as saving, deleting, editing, sharing,
 * or bulk operations for selected items.
 *
 * The purpose of an action bar is to provide quick and convenient access to
 * frequently used functionalities, enabling users to perform common tasks efficiently.
 * It enhances usability by organizing important actions in a visually prominent and easily accessible location.
 *
 * The action bar's design and layout can vary based on the platform or application,
 * but its primary goal remains consistent—to
 * empower users to interact with the software and perform desired actions effortlessly.
 *
 * @exampleComponent limel-example-action-bar-basic
 * @exampleComponent limel-example-action-bar-overflow-menu
 * @exampleComponent limel-example-action-bar-selected-item
 * @exampleComponent limel-example-action-bar-colors
 * @exampleComponent limel-example-action-bar-floating
 * @exampleComponent limel-example-action-bar-styling
 * @exampleComponent limel-example-action-bar-as-primary-component
 * @exampleComponent limel-example-action-bar-icon-title
 */
@Component({
    tag: 'limel-action-bar',
    shadow: true,
    styleUrl: 'action-bar.scss',
})
export class ActionBar {
    /**
     * Items that are placed in the action bar.
     * These represent primary actions.
     */
    @Prop()
    public actions: Array<ActionBarItem | ListSeparator> = [];

    /**
     * A label used to describe the purpose of the element to users
     * of assistive technologies, like screen readers.
     * If not set, a localized default ("Action bar" in English, translated
     * via the `language` prop) is used, so the element is never announced
     * without a name. Override this when a more specific label would help
     * users tell multiple action bars apart — for example "Bulk actions"
     * or "Contextual actions".
     */
    @Prop({ reflect: true })
    public accessibleLabel?: string;

    /**
     * Defines the language for translations.
     *
     * Defaults to the `defaultLanguage` of `limel-config`, then to the language
     * of the page, then to English.
     */
    @Prop()
    public language?: Languages;

    /**
     * - When set to `fullWidth`, the component will take the
     * entire width of its container.
     * - When set to `floating`, the component will get basic stylings
     * to visualize the floating state.
     * :::note
     * You should still properly position the component
     * according to the structure of your user interface.
     * For example, use an `absolute` or `fixed` position.
     * :::
     */
    @Prop({ reflect: true })
    public layout?: 'fullWidth' | 'floating';

    /**
     * @deprecated The prop has no effect any longer.
     * It will be removed in a future major version.
     * If you need this behavior, implement the expand/shrink (or resize) in
     * the consuming UI instead.
     */
    @Prop({ reflect: true })
    public collapsible = false;

    /**
     * Defines the location that the content of the overflow menu
     * appears, in relation to its trigger.
     */
    @Prop({ reflect: true })
    public openDirection: OpenDirection;

    /**
     * Fired when a action bar item has been clicked.
     * @public
     */
    @Event()
    public itemSelected: EventEmitter<ActionBarItem>;

    @Element()
    private readonly host: HTMLElement;

    @State()
    private overflowCutoff: number = this.actions.length;

    private hasRendered = false;
    private intersectionObserver: IntersectionObserver;
    private isFirstIntersectionCheck = true;
    private actionBarItems: HTMLLimelActionBarItemElement[] = [];

    public componentWillLoad() {
        if (this.collapsible) {
            console.warn(
                'The `collapsible` prop on `limel-action-bar` is deprecated and no longer has any effect. It will be removed in a future major version. If you need expand/shrink behavior, implement it in the consuming UI instead of relying on the action bar itself.'
            );
        }
    }

    public connectedCallback() {
        if (this.hasRendered) {
            this.createIntersectionObserver();
        }
    }

    public componentDidRender() {
        if (!this.haveItemsChanged()) {
            return;
        }

        this.intersectionObserver?.disconnect();
        this.createIntersectionObserver();
    }

    public disconnectedCallback() {
        this.intersectionObserver?.disconnect();
        this.intersectionObserver = undefined;
        this.actionBarItems = [];
    }

    public render() {
        this.hasRendered = true;
        let overflowActions: Array<MenuItem | ListSeparator> = [];
        if (this.actions.length > 0) {
            overflowActions = this.actions.slice(this.overflowCutoff);
        }

        return (
            <Host
                aria-label={
                    this.accessibleLabel ??
                    translate.get('action-bar', this.language)
                }
                class={{
                    'is-full-width': this.layout === 'fullWidth',
                    'is-floating': this.layout === 'floating',
                }}
                role="grid"
            >
                <div class="items" role="rowgroup">
                    {this.actions.map(this.renderActionBarItem)}
                </div>
                {this.renderOverflowMenu(overflowActions)}
            </Host>
        );
    }

    private readonly renderActionBarItem = (
        item: ActionBarItem,
        index: number
    ) => {
        return (
            <limel-action-bar-item
                item={item}
                onSelect={this.handleSelect}
                isVisible={this.isVisible(index)}
                role="gridcell"
            />
        );
    };

    private readonly renderOverflowMenu = (
        items: Array<MenuItem | ListSeparator>
    ) => {
        if (!(this.actions.length - this.overflowCutoff)) {
            return;
        }

        return (
            <limel-action-bar-overflow-menu
                openDirection={this.openDirection}
                items={items}
                onSelect={this.handleSelect}
                role="gridcell"
            />
        );
    };

    private isVisible(index: number) {
        return index < this.overflowCutoff;
    }

    private readonly handleSelect = (
        event: CustomEvent<ActionBarItem | ListSeparator>
    ) => {
        event.stopPropagation();
        if (isItem(event.detail)) {
            this.itemSelected.emit(event.detail);
        }
    };

    private readonly handleIntersection = (
        entries: IntersectionObserverEntry[]
    ) => {
        const intersectingItems = entries.filter(
            (entry) => entry.isIntersecting
        );

        const notIntersectingItems = entries.filter(
            (entry) => !entry.isIntersecting
        );

        if (this.isFirstIntersectionCheck) {
            this.overflowCutoff = intersectingItems.length;
        } else {
            this.overflowCutoff =
                this.overflowCutoff +
                intersectingItems.length -
                notIntersectingItems.length;
        }

        this.isFirstIntersectionCheck = false;
    };

    private createIntersectionObserver() {
        const options = {
            root: this.host.shadowRoot.querySelector('.items'),
            rootMargin: '0px',
            threshold: 1,
        };

        this.overflowCutoff = this.actions.length;
        this.isFirstIntersectionCheck = true;

        this.actionBarItems = [];

        this.intersectionObserver = new IntersectionObserver(
            this.handleIntersection,
            options
        );

        for (const actionBarItem of this.host.shadowRoot.querySelectorAll(
            'limel-action-bar-item'
        )) {
            this.observe(actionBarItem);
        }
    }

    private observe(actionBarItem: HTMLLimelActionBarItemElement) {
        this.intersectionObserver.observe(actionBarItem);
        this.actionBarItems.push(actionBarItem);
    }

    private haveItemsChanged() {
        const someItemRemoved = this.actionBarItems.some(
            (actionBarItem: HTMLLimelActionBarItemElement) =>
                !this.host.shadowRoot.contains(actionBarItem)
        );

        const someItemAdded = [
            ...this.host.shadowRoot.querySelectorAll('limel-action-bar-item'),
        ].some(
            (actionBarItem: HTMLLimelActionBarItemElement) =>
                !this.actionBarItems.includes(actionBarItem)
        );

        return someItemRemoved || someItemAdded;
    }
}
