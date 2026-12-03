import { Component, Prop, h, Element, Host, Watch } from '@stencil/core';
import { Link } from '../../global/shared-types/link.types';
import { getRel, hasUnsafeProtocol } from '../../util/link-helper';
import { getMouseEventHandlers } from '../../util/3d-tilt-hover-effect';
import { IconName } from '../../global/shared-types/icon.types';
import { Badge } from '../../global/shared-types/badge.types';
import {
    getBadgeProps,
    getBadgeText,
    hasBadge,
} from '../badge/get-badge-props';
import { clickOnEnterOrSpace } from '../../util/click-on-enter-or-space';

const ANCHOR_ID = 'shortcut';

/**
 * This component can be used on places such as a start page or a dashboard.
 * Clicking on the component should navigate the user to a new screen,
 * to which you need to provide a URL, by specifying an `href` for the `link` property.
 *
 * By default, this navigation will happen within the same browser tab.
 * However, it is possible to override that behavior, by specifying a `target`
 * for the `link` property
 *
 * A shortcut without a `link` is not interactive. It cannot be focused,
 * and does not look clickable. The same goes for a shortcut that is
 * `disabled`, or one where the `href` of the `link` can run a script,
 * such as a `javascript:` URL. Such an `href` is ignored.
 *
 * If a click should act on something other than navigation, such as
 * opening a dialog, set `clickable` and listen for the `click` event.
 * To handle navigation yourself, for example with a router, still supply
 * an `href` and call `preventDefault()` on the click. See the click
 * handler example.
 *
 * @exampleComponent limel-example-shortcut-basic
 * @exampleComponent limel-example-shortcut-notification
 * @exampleComponent limel-example-shortcut-disabled
 * @exampleComponent limel-example-shortcut-styling
 * @exampleComponent limel-example-shortcut-clickable
 * @exampleComponent limel-example-shortcut-with-click-handler
 */

@Component({
    tag: 'limel-shortcut',
    shadow: true,
    styleUrl: 'shortcut.scss',
})
export class Shortcut {
    /**
     * Name of icon for the shortcut.
     */
    @Prop({ reflect: true })
    public icon: IconName;

    /**
     * The text to show below the shortcut. A long label will be truncated.
     * The label, and the `title` of the `link`, are shown in a tooltip
     * when the shortcut is hovered.
     */
    @Prop({ reflect: true })
    public label?: string = null;

    /**
     * Set to `true` if shortcut is disabled.
     * A disabled shortcut cannot be focused, does not navigate, and does
     * not pass on clicks on it.
     */
    @Prop({ reflect: true })
    public disabled?: boolean = false;

    /**
     * If specified, will display a notification badge
     * on the shortcut. The badge is also announced by assistive technology,
     * as the last part of the shortcut's accessible name. Use a `Badge` to
     * also say what the badge counts, and to give it colors.
     * `0` and an empty string display no badge, and neither does a `Badge`
     * with the label `0`.
     */
    @Prop()
    public badge?: number | string | Badge;

    /**
     * If supplied, the shortcut will be a clickable link.
     *
     * An `href` that is empty, or that can run a script, such as one with
     * the protocol `javascript:`, is ignored, and the shortcut is then not
     * a link.
     */
    @Prop()
    public link?: Link;

    /**
     * Set to `true` if the shortcut should act on a click, but has no URL to
     * navigate to. For instance, when a click opens a dialog.
     * Listen for the `click` event on the shortcut itself.
     *
     * The shortcut then looks and behaves like one with a `link`: it gets
     * a shadow, `cursor: pointer`, and on hover the elevation, the tilt that
     * follows the cursor, and the glow. It can also be reached with the
     * keyboard, where it is announced as a button, and pressing `Enter`
     * or `Space` clicks it.
     *
     * Has no effect when a `link` is supplied, since the shortcut then is a
     * link. Prefer a `link` whenever there is somewhere to go.
     */
    @Prop({ reflect: true })
    public clickable? = false;

    @Element()
    private host: HTMLElement;

    private handleMouseEnter: () => void;
    private handleMouseLeave: () => void;
    private cleanup3dHoverEffect?: () => void;
    private hrefWarnedAbout?: string;

    public componentWillLoad() {
        this.warnAboutUnsafeHref();
        const { handleMouseEnter, handleMouseLeave, cleanup } =
            getMouseEventHandlers(this.host);
        this.handleMouseEnter = handleMouseEnter;
        this.handleMouseLeave = handleMouseLeave;
        this.cleanup3dHoverEffect = cleanup;
    }

    public disconnectedCallback() {
        this.cleanup3dHoverEffect?.();
    }

    public render() {
        const rel = getRel(this.link?.target, this.link?.rel);
        const href = this.disabled ? undefined : this.getSafeHref();
        const actsAsButton = this.clickable && !this.getSafeHref();
        const isClickable = !!href || (actsAsButton && !this.disabled);
        const isNamed = !!href || this.disabled || actsAsButton;

        return (
            <Host
                onMouseEnter={isClickable ? this.handleMouseEnter : undefined}
                onMouseLeave={this.handleMouseLeave}
            >
                <a
                    id={ANCHOR_ID}
                    aria-disabled={this.disabled ? 'true' : 'false'}
                    href={href}
                    role={this.getRole(actsAsButton)}
                    tabindex={actsAsButton && !this.disabled ? 0 : undefined}
                    target={this.link?.target}
                    rel={rel}
                    aria-label={isNamed ? this.getAriaLabel() : undefined}
                    onClick={this.stopClickWhenDisabled}
                    onKeyDown={
                        actsAsButton && !this.disabled
                            ? this.handleKeyDown
                            : undefined
                    }
                >
                    <limel-icon name={this.icon} />
                    {isClickable && <limel-3d-hover-effect-glow />}
                </a>
                {this.renderLabel(isNamed)}
                {this.renderNotification(isNamed)}
                {this.renderTooltip()}
            </Host>
        );
    }

    private readonly renderTooltip = () => {
        const title = this.link?.title;
        const label = this.label || title;
        if (!label) {
            return;
        }

        return (
            <limel-tooltip
                elementId={ANCHOR_ID}
                label={label}
                helperLabel={this.label ? title : undefined}
            />
        );
    };

    private getRole(actsAsButton: boolean): string | undefined {
        if (actsAsButton) {
            return 'button';
        }

        return this.disabled ? 'link' : undefined;
    }

    private getSafeHref(): string | undefined {
        const href = this.link?.href;
        if (href && !hasUnsafeProtocol(href)) {
            return href;
        }
    }

    // The watcher is active before the component has loaded, so without the
    // memory of the last warning, a `link` that is set right after the
    // element is created would be warned about twice.
    @Watch('link')
    protected warnAboutUnsafeHref() {
        const href = this.link?.href;
        const unsafeHref = href && hasUnsafeProtocol(href) ? href : undefined;
        if (unsafeHref === this.hrefWarnedAbout) {
            return;
        }

        this.hrefWarnedAbout = unsafeHref;
        if (!unsafeHref) {
            return;
        }

        console.warn(
            'limel-shortcut: the `href` of the `link` is ignored, because it is not a string, or because a URL with its protocol can run a script.',
            this.host
        );
    }

    private readonly renderLabel = (isNamed: boolean) => {
        if (this.label) {
            return (
                <span
                    aria-hidden={isNamed ? 'true' : undefined}
                    onClick={this.stopClickWhenDisabled}
                >
                    {this.label}
                </span>
            );
        }
    };

    private readonly getAriaLabel = () => {
        const parts = [
            this.label,
            this.link?.title,
            hasBadge(this.badge) ? getBadgeText(this.badge) : undefined,
        ].filter(Boolean);

        return parts.join('. ') || undefined;
    };

    private readonly renderNotification = (isNamed: boolean) => {
        if (hasBadge(this.badge)) {
            return (
                <limel-badge
                    aria-hidden={isNamed ? 'true' : undefined}
                    {...getBadgeProps(this.badge)}
                    onClick={this.stopClickWhenDisabled}
                />
            );
        }
    };

    private readonly handleKeyDown = (event: KeyboardEvent) => {
        clickOnEnterOrSpace(event, this.host);
    };

    private readonly stopClickWhenDisabled = (event: MouseEvent) => {
        if (!this.disabled) {
            return;
        }

        event.preventDefault();
        event.stopPropagation();
    };
}
