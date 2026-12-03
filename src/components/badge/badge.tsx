import { Component, Prop, h, Host } from '@stencil/core';
import { abbreviate } from './format';
import { Badge } from '../../global/shared-types/badge.types';

/**
 * The Badge component can be used to display a notification badge,
 * optionally with a number or a text label.
 *
 * A badge only shows a number or a short text, so a screen reader cannot
 * know what it counts. Use the `description` to say it, for example
 * "unread emails". A screen reader then reads the full number together with
 * the description, even when the badge shows an abbreviated number, and users
 * who hover the badge see the same text in a tooltip.
 *
 * @exampleComponent limel-example-badge-basic
 * @exampleComponent limel-example-badge-number
 * @exampleComponent limel-example-badge-string
 * @exampleComponent limel-example-badge-description
 * @exampleComponent limel-example-badge-colors
 */
@Component({
    tag: 'limel-badge',
    styleUrl: 'badge.scss',
    shadow: true,
})
export class BadgeComponent implements Badge {
    /**
     * Label to display in the badge.
     * Numeric labels larger than 999 will be rounded and abbreviated.
     * String labels get truncated if their length is longer than
     * six characters.
     */
    @Prop({ reflect: true })
    public label?: number | string;

    /**
     * Says what the badge is about, for example "unread emails".
     * Screen readers read it after the label: the full number, not the
     * abbreviated one, and the same text is shown in a tooltip on hover.
     * Without a `label`, the description alone is read and shown, which
     * makes it possible to describe a badge that is only a dot, for example
     * "New activity".
     */
    @Prop()
    public description?: string;

    public render() {
        const text = this.getText();
        const hasTooltip = !!this.description || this.labelIsLarge();

        return (
            <Host class={{ 'has-tooltip': hasTooltip }}>
                <span id="badge" aria-hidden={text ? 'true' : undefined}>
                    {this.renderLabel()}
                </span>
                {text && <p>{text}</p>}
                {hasTooltip && <limel-tooltip elementId="badge" label={text} />}
            </Host>
        );
    }

    private renderLabel() {
        if (typeof this.label === 'number') {
            return abbreviate(this.label);
        }

        return this.label;
    }

    private hasLabel() {
        return (
            this.label !== undefined && this.label !== null && this.label !== ''
        );
    }

    private getText() {
        return [this.hasLabel() ? String(this.label) : '', this.description]
            .filter(Boolean)
            .join(' ');
    }

    private labelIsLarge() {
        const largeNumericLabel = 999;
        const largeStringLabel = 6;

        return (
            (typeof this.label === 'number' &&
                this.label > largeNumericLabel) ||
            (typeof this.label === 'string' &&
                this.label.length > largeStringLabel)
        );
    }
}
