import { Component, h, Prop, State, Host } from '@stencil/core';
import { OpenDirection } from '../menu/menu.types';
import { Help } from '../help/help.types';
import { Link } from '../../global/shared-types/link.types';
import { Languages } from '../date-picker/date.types';
import translate from '../../global/translations';

const DEFAULT_TRIGGER = '?';

/**
 * A good design is self-explanatory! However, sometimes concepts are
 * too complex to understand, no matter how well-designed a user interface is.
 * In such cases, contextual help can be a great way to provide users with
 * help precisely where and when users need it.
 *
 * In app interface design, providing contextual help emerges as a viable practice
 * for enhancing user experience and usability.
 * Contextual help serves as a quick-to-access guiding,
 * empowering users to more easily understand and navigate through
 * the intricacies of an application.
 *
 * Using this component designers empower users to grasp the functionality
 * of an app more effortlessly, minimizes the learning curve,
 * transforming complex features into accessible opportunities for exploration.
 *
 * When the help opens, its popup is a dialog that takes the focus, so that
 * a screen reader announces it. Esc, or a click outside, closes it and
 * gives the focus back to the trigger.
 *
 * @exampleComponent limel-example-help-basic
 * @exampleComponent limel-example-read-more
 * @exampleComponent limel-example-help-accessible-label
 * @exampleComponent limel-example-open-direction
 * @exampleComponent limel-example-placement
 */
@Component({
    tag: 'limel-help',
    shadow: true,
    styleUrl: 'help.scss',
})
export class HelpComponent implements Help {
    /**
     * {@inheritdoc Help.accessibleLabel}
     */
    @Prop()
    public accessibleLabel?: string;

    /**
     * Defines the language for translations.
     * Will translate the translatable strings on the component, for example
     * the name of the trigger that `accessibleLabel` is a part of.
     * Defaults to the `defaultLanguage` of `limel-config`, then to the language
     * of the page, then to English.
     */
    @Prop()
    public language?: Languages;

    /**
     * {@inheritdoc Help.value}
     */
    @Prop()
    public value: string;

    /**
     * {@inheritdoc Help.trigger}
     */
    @Prop()
    public trigger: string = DEFAULT_TRIGGER;

    /**
     * {@inheritdoc Help.readMoreLink}
     */
    @Prop()
    public readMoreLink?: Link;

    /**
     * {@inheritdoc Help.openDirection}
     */
    @Prop({ reflect: true })
    public openDirection: OpenDirection = 'top-start';

    @State()
    private isOpen = false;

    public render() {
        return (
            <Host>
                <limel-popover
                    open={this.isOpen}
                    onClose={this.onPopoverClose}
                    openDirection={this.openDirection}
                    popupRole="dialog"
                    accessibleLabel={this.getNameWithoutTriggerText()}
                >
                    <button
                        slot="trigger"
                        type="button"
                        aria-label={this.getTriggerLabel()}
                        onClick={this.openPopover}
                        class={{
                            'is-open': this.isOpen,
                        }}
                    >
                        {this.trigger}
                    </button>
                    <limel-help-content
                        value={this.value}
                        readMoreLink={this.readMoreLink}
                    />
                </limel-popover>
            </Host>
        );
    }

    private getNameWithoutTriggerText() {
        if (!this.accessibleLabel) {
            return translate.get('help.label', this.language);
        }

        return translate.get('help.about', this.language, {
            label: this.accessibleLabel,
        });
    }

    private getTriggerLabel() {
        const hasCustomTrigger =
            !!this.trigger && this.trigger !== DEFAULT_TRIGGER;

        if (!hasCustomTrigger) {
            return this.getNameWithoutTriggerText();
        }

        return this.accessibleLabel
            ? `${this.trigger}: ${this.getNameWithoutTriggerText()}`
            : undefined;
    }

    private openPopover = (event: MouseEvent) => {
        event.stopPropagation();
        this.isOpen = true;
    };

    private onPopoverClose = (event: CustomEvent) => {
        event.stopPropagation();
        this.isOpen = false;
    };
}
