import {
    Component,
    Element,
    Event,
    EventEmitter,
    forceUpdate,
    h,
    Host,
    Listen,
    Prop,
    State,
    Watch,
} from '@stencil/core';
import { Languages } from '../date-picker/date.types';
import { ListItem } from '../list-item/list-item.types';
import translate from '../../global/translations';
import { ImageTemplate } from '../../util/image.template';
import { rememberFailedImage } from '../../util/failed-images';
import { getBadgeProps } from '../badge/get-badge-props';
import { initialsReplaceImage } from '../initials/initials-fallback';
import {
    findNavigationTarget,
    findTabStop,
    isNavigationKey,
    NavigationOptions,
    NO_NAVIGATION_TARGET,
} from '../../util/keyboard-navigation';
import { Avatar, AvatarsType } from './avatars.types';
import {
    avatarGeometry,
    getRequestedCount,
    getSlotCount,
    getVisibleCount,
} from './get-visible-count';

const DEFAULT_MAX_VISIBLE = 5;

const NAVIGATION: NavigationOptions<HTMLElement> = {
    orientation: 'horizontal',
};

/**
 * Avatars show a group of people in a row, as small pictures that overlap.
 * Use them to tell users who is involved in something, for example the
 * participants of a meeting, or the colleagues who work on a deal.
 *
 * Each person has a name, and optionally a picture, a helper label and a
 * status. Hovering an avatar, or moving the focus to it, shows its details.
 * When there are more people than there is room for, the rest are gathered
 * in a `+X` tile.
 *
 * @exampleComponent limel-example-avatars-basic
 * @exampleComponent limel-example-avatars-single
 * @exampleComponent limel-example-avatars-pictures
 * @exampleComponent limel-example-avatars-status
 * @exampleComponent limel-example-avatars-selectable
 * @exampleComponent limel-example-avatars-reorder
 * @exampleComponent limel-example-avatars-max-visible
 * @exampleComponent limel-example-avatars-styling
 * @beta
 */
@Component({
    tag: 'limel-avatars',
    shadow: true,
    styleUrl: 'avatars.scss',
})
export class Avatars {
    /**
     * The avatars to show, in the order that they are shown.
     */
    @Prop()
    public items: Avatar[] = [];

    /**
     * The most avatars to show before the rest are gathered in a `+X` tile.
     * If only one avatar would be left out, it is shown instead of `+1`.
     *
     * The component shows fewer avatars than this when it does not have room
     * for them.
     */
    @Prop()
    public maxVisible: number = DEFAULT_MAX_VISIBLE;

    /**
     * Defines the language for translations.
     * Will translate the texts that the component writes itself, such as the
     * name of the `+X` tile.
     *
     * Defaults to the `defaultLanguage` of `limel-config`, then to the language
     * of the page, then to English.
     */
    @Prop()
    public language?: Languages;

    /**
     * The type of the component. Omit it to get regular avatars that only
     * show their details. Available types are:
     * `selectable`: the avatars can be selected, in the row as well as in the
     * list of the `+X` tile. Move between the avatars with the arrow keys.
     */
    @Prop()
    public type?: AvatarsType;

    /**
     * The name of the group of avatars, which a screen reader announces when
     * the focus moves into it, for example "Team members working on this
     * project". Without one, a screen reader reads the names of the avatars
     * without saying what they have in common.
     */
    @Prop()
    public accessibleLabel?: string;

    /**
     * Fired when an avatar is selected, in the row or in the list of the
     * `+X` tile. Only fired if `type` is set to `selectable`.
     *
     * The event carries the avatar exactly as it is in `items`, so its
     * `selected` is the value from before the pick. Update `items` to show
     * the new selection.
     */
    @Event()
    private readonly change: EventEmitter<Avatar>;

    @Element()
    private readonly host: HTMLLimelAvatarsElement;

    private availableWidth?: number;

    private avatarSize: number = avatarGeometry.defaultSize;

    private visibleCount?: number;

    private listItems?: ListItemsCache;

    private overflowOpened = false;

    private observedAvatar?: HTMLLIElement;

    private hadFocus = false;

    @State()
    private overflowOpen = false;

    @State()
    private activeIndex = 0;

    private tabStop = 0;

    private resizeObserver?: ResizeObserver;

    public connectedCallback() {
        if (typeof ResizeObserver === 'undefined') {
            return;
        }

        this.resizeObserver = new ResizeObserver(this.measure);
        this.resizeObserver.observe(this.host);
        if (this.observedAvatar) {
            this.resizeObserver.observe(this.observedAvatar);
        }
    }

    public componentWillLoad() {
        this.warnAboutMaxVisible();
    }

    public componentWillRender() {
        this.hadFocus = !!this.host.shadowRoot?.activeElement;
        if (this.overflowOpen && this.getHiddenCount() === 0) {
            this.overflowOpen = false;
        }
    }

    public componentDidRender() {
        this.observeFirstAvatar();
        this.keepFocusInside();
    }

    public disconnectedCallback() {
        this.resizeObserver?.disconnect();
        this.resizeObserver = undefined;
    }

    public render() {
        const items = this.items ?? [];
        if (items.length === 0) {
            return;
        }

        const count = getVisibleCount(
            items.length,
            this.maxVisible,
            this.availableWidth,
            this.avatarSize
        );
        this.visibleCount = count;
        const hidden = items.slice(count);
        const stops = Array.from({
            length: getSlotCount(items.length, count),
        });
        this.tabStop = findTabStop(stops, this.activeIndex);

        return (
            <Host style={this.getStyle(items.length)}>
                <ul
                    role={this.isSelectable() ? 'toolbar' : undefined}
                    aria-label={this.accessibleLabel}
                >
                    {items
                        .slice(0, count)
                        .map((item, index) =>
                            this.renderAvatar(item, index, count)
                        )}
                    {hidden.length > 0 && this.renderOverflow(hidden, count)}
                </ul>
            </Host>
        );
    }

    private getHiddenCount() {
        const total = this.items?.length ?? 0;

        return (
            total -
            getVisibleCount(
                total,
                this.maxVisible,
                this.availableWidth,
                this.avatarSize
            )
        );
    }

    private observeFirstAvatar() {
        const avatar = this.host.shadowRoot?.querySelector('li') ?? undefined;
        if (avatar === this.observedAvatar) {
            return;
        }

        if (this.observedAvatar) {
            this.resizeObserver?.unobserve(this.observedAvatar);
        }

        this.observedAvatar = avatar;
        if (avatar) {
            this.resizeObserver?.observe(avatar);
        }
    }

    private keepFocusInside() {
        if (!this.hadFocus || this.host.shadowRoot?.activeElement) {
            return;
        }

        this.host.shadowRoot
            ?.querySelector<HTMLElement>('ul > li > limel-popover > button')
            ?.focus();
    }

    private getStyle(total: number) {
        const slots = getSlotCount(
            total,
            getRequestedCount(total, this.maxVisible)
        );

        return {
            '--limel-avatars-default-size': `${avatarGeometry.defaultSize}rem`,
            '--limel-avatars-overlap': `${avatarGeometry.overlap}`,
            '--limel-avatars-spread': `${avatarGeometry.spread}`,
            '--limel-avatars-ring': `${avatarGeometry.ring}rem`,
            '--limel-avatars-slots': `${slots}`,
        };
    }

    private readonly measure = (entries: ResizeObserverEntry[]) => {
        const rootFontSize = Number.parseFloat(
            getComputedStyle(document.documentElement).fontSize
        );
        if (!rootFontSize) {
            return;
        }

        for (const { target, contentRect } of entries) {
            const rem = contentRect.width / rootFontSize;
            if (target === this.host) {
                this.availableWidth = rem;
            } else if (rem) {
                this.avatarSize = rem;
            }
        }

        const total = this.items?.length ?? 0;
        const count = getVisibleCount(
            total,
            this.maxVisible,
            this.availableWidth,
            this.avatarSize
        );
        if (count !== this.visibleCount) {
            forceUpdate(this);
        }
    };

    private renderAvatar(item: Avatar, index: number, layers: number) {
        const id = `avatar-${index}`;
        const status = item.badge?.description;
        const helperLabel =
            [item.helperLabel, status].filter(Boolean).join(' · ') || undefined;

        const selectable = this.isSelectable();

        return (
            <li
                role={selectable ? 'none' : undefined}
                id={selectable ? undefined : id}
                tabindex={selectable ? undefined : 0}
                aria-label={selectable ? undefined : item.name}
                style={{ '--limel-avatars-layer': `${layers - index}` }}
            >
                {this.renderPicture(item)}
                {selectable && this.renderAvatarButton(item, index, id)}
                {item.badge && (
                    <limel-badge style={getBadgeProps(item.badge).style} />
                )}
                <limel-tooltip
                    key={selectable ? 'button' : 'item'}
                    elementId={id}
                    label={item.name}
                    helperLabel={helperLabel}
                />
            </li>
        );
    }

    private renderAvatarButton(item: Avatar, index: number, id: string) {
        return (
            <button
                id={id}
                type="button"
                tabindex={this.getTabIndex(index)}
                aria-label={item.name}
                aria-pressed={item.selected ? 'true' : 'false'}
                aria-disabled={item.disabled ? 'true' : undefined}
                onClick={() => this.selectAvatar(item)}
            />
        );
    }

    private renderPicture(item: Avatar) {
        const image = item.image;
        const initials = { name: item.name, nameType: item.nameType };
        if (image && !initialsReplaceImage(image, initials)) {
            return (
                <ImageTemplate
                    image={{ ...image, alt: '' }}
                    onError={() => this.handleImageError(image.src)}
                />
            );
        }

        return (
            <limel-initials
                name={initials.name}
                nameType={initials.nameType}
                aria-hidden="true"
            />
        );
    }

    private renderOverflow(hidden: Avatar[], index: number) {
        const selected = this.isSelectable() && hidden.some(isSelected);
        const label = translate.get(
            selected ? 'avatars.more-with-selected' : 'avatars.more',
            this.language,
            { count: hidden.length }
        );

        return (
            <li role={this.isSelectable() ? 'none' : undefined}>
                <limel-popover
                    open={this.overflowOpen}
                    popupRole="dialog"
                    accessibleLabel={label}
                    onClose={this.closeOverflow}
                >
                    <button
                        slot="trigger"
                        type="button"
                        aria-label={label}
                        data-selected={selected ? '' : undefined}
                        tabindex={this.getTabIndex(index)}
                        onClick={this.toggleOverflow}
                    >
                        +{hidden.length}
                    </button>
                    <limel-list
                        type={this.type}
                        items={
                            this.overflowOpened
                                ? this.getListItems(hidden)
                                : NO_ITEMS
                        }
                        style={listStyle}
                        onChange={this.stopListEvent}
                        onInteract={this.handleListInteract}
                    />
                </limel-popover>
            </li>
        );
    }

    private isSelectable() {
        return this.type === 'selectable';
    }

    private getTabIndex(index: number) {
        if (!this.isSelectable()) {
            return 0;
        }

        return index === this.tabStop ? 0 : -1;
    }

    private selectAvatar(item: Avatar) {
        if (!this.isSelectable() || item.disabled) {
            return;
        }

        this.change.emit(item);
    }

    private getNavigableElements(): HTMLElement[] {
        return [
            ...this.host.shadowRoot.querySelectorAll<HTMLElement>(
                'ul > li > button, ul > li > limel-popover > button'
            ),
        ];
    }

    @Listen('focusin')
    protected handleFocusIn(event: FocusEvent) {
        if (!this.isSelectable()) {
            return;
        }

        const index = this.getNavigableElements().findIndex((element) =>
            element.contains(event.composedPath()[0] as Node)
        );
        if (index === -1) {
            return;
        }

        this.activeIndex = index;
    }

    @Listen('keydown')
    protected handleKeyDown(event: KeyboardEvent) {
        if (!this.isSelectable() || !isNavigationKey(event, NAVIGATION)) {
            return;
        }

        const elements = this.getNavigableElements();
        const current = elements.findIndex((element) =>
            element.contains(event.composedPath()[0] as Node)
        );
        if (current === -1) {
            return;
        }

        event.preventDefault();
        const target = findNavigationTarget(
            elements,
            event.key,
            current,
            NAVIGATION
        );
        if (target !== NO_NAVIGATION_TARGET) {
            elements[target].focus();
        }
    }

    private getListItems(hidden: Avatar[]): ListItem[] {
        const selectable = this.isSelectable();
        const cached = this.listItems;
        if (
            cached?.selectable === selectable &&
            cached.entries.length === hidden.length &&
            cached.entries.every(
                (entry, index) =>
                    entry.item === hidden[index] &&
                    entry.selected === hidden[index].selected &&
                    entry.disabled === hidden[index].disabled
            )
        ) {
            return cached.items;
        }

        const items = hidden.map((item) => toListItem(item, selectable));
        this.listItems = {
            selectable,
            entries: hidden.map((item) => ({
                item,
                selected: item.selected,
                disabled: item.disabled,
            })),
            items,
        };

        return items;
    }

    @Watch('items')
    protected forgetListItems() {
        this.listItems = undefined;
    }

    @Watch('maxVisible')
    protected warnAboutMaxVisible() {
        if (this.maxVisible >= 0) {
            return;
        }

        console.warn(
            `limel-avatars: maxVisible must be a number of 0 or more, but it is ${this.maxVisible}. It is treated as 0.`
        );
    }

    private readonly stopListEvent = (event: Event) => {
        event.stopPropagation();
    };

    private readonly handleListInteract = (event: CustomEvent<ListItem>) => {
        event.stopPropagation();
        this.overflowOpen = false;
        this.selectAvatar(event.detail?.value);
    };

    private readonly toggleOverflow = (event: MouseEvent) => {
        event.stopPropagation();
        this.overflowOpened = true;
        this.overflowOpen = !this.overflowOpen;
    };

    private readonly closeOverflow = (event: CustomEvent) => {
        event.stopPropagation();
        this.overflowOpen = false;
    };

    private readonly handleImageError = (src: string) => {
        rememberFailedImage(src);
        forceUpdate(this);
    };
}

function isSelected({ selected }: Avatar) {
    return !!selected;
}

const listStyle = {
    '--badge-max-width': '12rem',
    maxHeight: '16rem',
    overflowY: 'auto',
};

const NO_ITEMS: ListItem[] = [];

interface ListItemsCache {
    selectable: boolean;
    entries: Array<Pick<Avatar, 'selected' | 'disabled'> & { item: Avatar }>;
    items: ListItem[];
}

function toListItem(item: Avatar, selectable: boolean): ListItem {
    return {
        text: item.name,
        value: item,
        selected: selectable ? item.selected : undefined,
        disabled: selectable ? item.disabled : undefined,
        secondaryText: item.helperLabel,
        image: item.image && { ...item.image, alt: '' },
        initials: { name: item.name, nameType: item.nameType },
        primaryComponent: item.badge && {
            name: 'limel-badge',
            props: {
                label: item.badge.description,
                style: { ...getBadgeProps(item.badge).style, order: 2 },
            },
        },
    };
}
