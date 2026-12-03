import { Component, Prop, h, Host } from '@stencil/core';
import { abbreviate } from './format';

/**
 * The Badge component can be used to display a notification badge,
 * optionally with a number or a text label.
 *
 * A screen reader reads the full number, even when the badge shows an
 * abbreviated one. Users who hover an abbreviated or truncated badge see the
 * full label in a tooltip.
 *
 * @exampleComponent limel-example-badge-basic
 * @exampleComponent limel-example-badge-number
 * @exampleComponent limel-example-badge-string
 */
@Component({
    tag: 'limel-badge',
    styleUrl: 'badge.scss',
    shadow: true,
})
export class Badge {
    /**
     * Label to display in the badge.
     * Numeric labels larger than 999 will be rounded and abbreviated.
     * String labels get truncated if their length is longer than
     * six characters.
     */
    @Prop({ reflect: true })
    public label?: number | string;

    public render() {
        const text = this.getText();
        const hasTooltip = this.labelIsLarge();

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
        return this.hasLabel() ? String(this.label) : '';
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
