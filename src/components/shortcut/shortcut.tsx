import { Component, Prop, h, Element, Host, Watch } from '@stencil/core';
import { Link } from '../../global/shared-types/link.types';
import { getRel, hasUnsafeProtocol } from '../../util/link-helper';
import { getMouseEventHandlers } from '../../util/3d-tilt-hover-effect';
import { IconName } from '../../global/shared-types/icon.types';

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
 * To handle a click yourself, for example with a router, still supply
 * an `href` and call `preventDefault()` on the click. Without an `href`,
 * the shortcut cannot be focused and does not look clickable. See the
 * click handler example.
 *
 * @exampleComponent limel-example-shortcut-basic
 * @exampleComponent limel-example-shortcut-notification
 * @exampleComponent limel-example-shortcut-disabled
 * @exampleComponent limel-example-shortcut-styling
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
     * as the last part of the shortcut's accessible name.
     * `0` and an empty string display no badge.
     */
    @Prop({ reflect: true })
    public badge?: number | string;

    /**
     * If supplied, the shortcut will be a clickable link.
     *
     * An `href` that is empty, or that can run a script, such as one with
     * the protocol `javascript:`, is ignored, and the shortcut is then not
     * a link.
     */
    @Prop()
    public link?: Link;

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
        const isLink = !!href || this.disabled;

        return (
            <Host
                onMouseEnter={href ? this.handleMouseEnter : undefined}
                onMouseLeave={this.handleMouseLeave}
            >
                <a
                    id={ANCHOR_ID}
                    aria-disabled={this.disabled ? 'true' : 'false'}
                    href={href}
                    role={this.disabled ? 'link' : undefined}
                    target={this.link?.target}
                    rel={rel}
                    aria-label={isLink ? this.getAriaLabel() : undefined}
                    onClick={this.stopClickWhenDisabled}
                >
                    <limel-icon name={this.icon} />
                    {href && <limel-3d-hover-effect-glow />}
                </a>
                {this.renderLabel(isLink)}
                {this.renderNotification(isLink)}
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

    private readonly renderLabel = (isLink: boolean) => {
        if (this.label) {
            return (
                <span
                    aria-hidden={isLink ? 'true' : undefined}
                    onClick={this.stopClickWhenDisabled}
                >
                    {this.label}
                </span>
            );
        }
    };

    private readonly getAriaLabel = () => {
        const parts = [this.label, this.link?.title, this.badge].filter(
            Boolean
        );

        return parts.join('. ') || undefined;
    };

    private readonly renderNotification = (isLink: boolean) => {
        if (this.badge) {
            return (
                <limel-badge
                    aria-hidden={isLink ? 'true' : undefined}
                    label={this.badge}
                    onClick={this.stopClickWhenDisabled}
                />
            );
        }
    };

    private readonly stopClickWhenDisabled = (event: MouseEvent) => {
        if (!this.disabled) {
            return;
        }

        event.preventDefault();
        event.stopPropagation();
    };
}
