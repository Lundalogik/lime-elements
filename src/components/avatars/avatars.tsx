import {
    Component,
    Element,
    forceUpdate,
    h,
    Host,
    Prop,
    State,
} from '@stencil/core';
import { Languages } from '../date-picker/date.types';
import { ListItem } from '../list-item/list-item.types';
import translate from '../../global/translations';
import { ImageTemplate } from '../../util/image.template';
import { hasImageFailed, rememberFailedImage } from '../../util/failed-images';
import { Avatar } from './avatars.types';
import {
    avatarGeometry,
    getRequestedCount,
    getVisibleCount,
} from './get-visible-count';

const DEFAULT_MAX_VISIBLE = 5;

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

    @Element()
    private readonly host: HTMLLimelAvatarsElement;

    @State()
    private availableWidth?: number;

    @State()
    private avatarSize: number = avatarGeometry.defaultSize;

    @State()
    private overflowOpen = false;

    private resizeObserver?: ResizeObserver;

    public connectedCallback() {
        if (typeof ResizeObserver === 'undefined') {
            return;
        }

        this.resizeObserver = new ResizeObserver(this.measure);
        this.resizeObserver.observe(this.host);
    }

    public componentDidRender() {
        const avatar = this.host.shadowRoot?.querySelector('li');
        if (avatar) {
            this.resizeObserver?.observe(avatar);
        }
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
        const hidden = items.slice(count);

        return (
            <Host style={this.getStyle(items.length)}>
                <ul>
                    {items
                        .slice(0, count)
                        .map((item, index) =>
                            this.renderAvatar(item, index, count)
                        )}
                    {hidden.length > 0 && this.renderOverflow(hidden)}
                </ul>
            </Host>
        );
    }

    private getStyle(total: number) {
        const requested = getRequestedCount(total, this.maxVisible);
        const slots = requested < total ? requested + 1 : requested;

        return {
            '--limel-avatars-default-size': `${avatarGeometry.defaultSize}rem`,
            '--limel-avatars-overlap': `${avatarGeometry.overlap}`,
            '--limel-avatars-spread': `${avatarGeometry.spread}`,
            '--limel-avatars-ring': `${avatarGeometry.ring}rem`,
            '--limel-avatars-slots': `${slots}`,
        };
    }

    private readonly measure = () => {
        const rootFontSize = Number.parseFloat(
            getComputedStyle(document.documentElement).fontSize
        );
        if (!rootFontSize) {
            return;
        }

        this.availableWidth = this.host.clientWidth / rootFontSize;

        const avatar = this.host.shadowRoot?.querySelector('li');
        if (avatar?.offsetWidth) {
            this.avatarSize = avatar.offsetWidth / rootFontSize;
        }
    };

    private renderAvatar(item: Avatar, index: number, layers: number) {
        const id = `avatar-${index}`;
        const status = item.badge?.description;
        const helperLabel =
            [item.helperLabel, status].filter(Boolean).join(' · ') || undefined;

        return (
            <li
                id={id}
                tabindex="0"
                aria-label={item.name}
                style={{ '--limel-avatars-layer': `${layers - index}` }}
            >
                {this.renderPicture(item)}
                {item.badge && <limel-badge style={getBadgeStyle(item)} />}
                <limel-tooltip
                    elementId={id}
                    label={item.name}
                    helperLabel={helperLabel}
                />
            </li>
        );
    }

    private renderPicture(item: Avatar) {
        const image = item.image;
        if (image && !hasImageFailed(image.src)) {
            return (
                <ImageTemplate
                    image={{ ...image, alt: '' }}
                    onError={() => this.handleImageError(image.src)}
                />
            );
        }

        return <limel-initials name={item.name} nameType={item.nameType} />;
    }

    private renderOverflow(hidden: Avatar[]) {
        const label = translate.get('avatars.more', this.language, {
            count: hidden.length,
        });

        return (
            <li>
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
                        onClick={this.toggleOverflow}
                    >
                        +{hidden.length}
                    </button>
                    <limel-list
                        items={hidden.map((item) => toListItem(item))}
                        style={listStyle}
                    />
                </limel-popover>
            </li>
        );
    }

    private readonly toggleOverflow = (event: MouseEvent) => {
        event.stopPropagation();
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

const listStyle = {
    '--badge-max-width': '12rem',
    maxHeight: '16rem',
    overflowY: 'auto',
};

function getBadgeStyle({ badge }: Avatar) {
    return {
        '--badge-background-color': badge.backgroundColor,
        '--badge-text-color': badge.color,
    };
}

function toListItem(item: Avatar): ListItem {
    return {
        text: item.name,
        secondaryText: item.helperLabel,
        image: item.image && { ...item.image, alt: '' },
        initials: { name: item.name, nameType: item.nameType },
        primaryComponent: item.badge && {
            name: 'limel-badge',
            props: {
                label: item.badge.description,
                style: { ...getBadgeStyle(item), order: 2 },
            },
        },
    };
}
