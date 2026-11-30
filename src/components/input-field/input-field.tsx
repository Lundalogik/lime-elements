import { MDCTextField } from '@material/textfield';
import {
    Component,
    Element,
    Event,
    EventEmitter,
    h,
    Method,
    Prop,
    State,
    Watch,
    Host,
} from '@stencil/core';
import { debounce } from 'lodash-es';
import {
    ARROW_DOWN,
    ARROW_UP,
    ENTER,
    ESCAPE,
    SPACE,
    TAB,
} from '../../util/keycodes';
import { InputType } from '../input-field/input-field.types';
import { ListItem } from '../list-item/list-item.types';
import { getHref, getTarget, getRel } from '../../util/link-helper';
import { JSXBase } from '@stencil/core/internal';
import { createRandomString } from '../../util/random-string';
import { isTextEditingKey } from '../../util/typeahead';
import { setControlledElement } from '../../util/controlled-element';
import { createLiveMessage } from '../../util/live-message';
import { Languages } from '../date-picker/date.types';
import translate from '../../global/translations';
import { LimelListCustomEvent } from '../../components';
import { globalConfig } from '../../global/config';
import { IconName } from '../../global/shared-types/icon.types';

interface LinkProperties {
    href: string;
    target?: string;
    rel?: string;
}

const CHANGE_EVENT_DEBOUNCE_TIMEOUT = 300;
const RESIZE_HANDLER_DEBOUNCE_TIMEOUT = 100;
const MAX_FRAMES_TO_WAIT_FOR_LIST = 20;
const TEXT_INPUT_TYPES = new Set<InputType>([
    'email',
    'search',
    'tel',
    'text',
    'url',
    'urlAsText',
]);

/**
 * @exampleComponent limel-example-input-field-text
 * @exampleComponent limel-example-input-field-placeholder
 * @exampleComponent limel-example-input-field-text-multiple
 * @exampleComponent limel-example-input-field-number
 * @exampleComponent limel-example-input-field-autocomplete
 * @exampleComponent limel-example-input-field-icon-leading
 * @exampleComponent limel-example-input-field-icon-trailing
 * @exampleComponent limel-example-input-field-icon-both
 * @exampleComponent limel-example-input-field-showlink
 * @exampleComponent limel-example-input-field-error-icon
 * @exampleComponent limel-example-input-field-textarea
 * @exampleComponent limel-example-input-field-suffix
 * @exampleComponent limel-example-input-field-prefix
 * @exampleComponent limel-example-input-field-search
 * @exampleComponent limel-example-input-field-pattern
 * @exampleComponent limel-example-input-field-focus
 * @exampleComponent limel-example-input-field-selection
 */
@Component({
    tag: 'limel-input-field',
    shadow: { delegatesFocus: true },
    styleUrl: 'input-field.scss',
})
export class InputField {
    /**
     * Set to `true` to disable the field.
     * Use `disabled` to indicate that the field can normally be interacted
     * with, but is currently disabled. This tells the user that if certain
     * requirements are met, the field may become enabled again.
     */
    @Prop({ reflect: true })
    public disabled = false;

    /**
     * Set to `true` to make the field read-only.
     * Use `readonly` when the field is only there to present the data it holds,
     * and will not become possible for the current user to edit.
     */
    @Prop({ reflect: true })
    public readonly = false;

    /**
     * Set to `true` to indicate that the current value of the input field is
     * invalid.
     */
    @Prop({ reflect: true })
    public invalid = false;

    /**
     * The input label.
     */
    @Prop({ reflect: true })
    public label: string;

    /**
     * A hint about what to type, such as an example or the format of the
     * value. It is shown inside the field when the field is focused and empty,
     * and never when the field is `readonly`.
     *
     * Do not use it instead of a `label`, and do not put anything in it that
     * the user needs to know. It disappears when the user starts to type, and
     * some screen readers do not read it. Use `helperText` for that.
     */
    @Prop({ reflect: true })
    public placeholder: string;

    /**
     * Optional helper text to display below the input field when it has focus.
     * Screen readers read it as the description of the field, so use it for
     * what the user needs to know, such as the format of the value or a
     * requirement.
     */
    @Prop({ reflect: true })
    public helperText: string;

    /**
     * A short piece of text to display before the value inside the input field.
     * Displayed for all types except `textarea`.
     */
    @Prop({ reflect: true })
    public prefix: string;

    /**
     * A short piece of text to display after the value inside the input field.
     * Displayed for all types except `textarea`.
     */
    @Prop({ reflect: true })
    public suffix: string;

    /**
     * Set to `true` to indicate that the field is required.
     */
    @Prop({ reflect: true })
    public required = false;

    /**
     * The value of the field.
     */
    @Prop({ reflect: true })
    public value: string;

    /**
     * Trailing icon to show to the far right in the field.
     */
    @Prop({ reflect: true })
    public trailingIcon: IconName;

    /**
     * Leading icon to show to the far left in the field.
     */
    @Prop({ reflect: true })
    public leadingIcon: IconName;

    /**
     * Regular expression that the current value of the input field must match.
     * No forward slashes should be specified around the pattern.
     * Only used if type is `text`, `tel`, `email`, `url`, `urlAsText`,
     * `password`, or `search`.
     */
    @Prop({ reflect: true })
    public pattern: string;

    /**
     * Type of input.
     *
     * Note** regarding type `url`: `limel-input` uses the native validation
     * built into the browser for many types of input fields. The native
     * validation for `url` is very strict, and does not allow relative urls,
     * nor any other formats that are not a "fully qualified" url. To allow
     * such urls, use the type `urlAsText` instead. `urlAsText` works exactly
     * like `text` in all regards, except that it enables use of the `showLink`
     * property.
     */
    @Prop({ reflect: true })
    public type: InputType = 'text';

    /**
     * Set to `true` to format the current value of the input field only
     * if the field is of type number.
     * The number format is determined by the current language of the browser.
     */
    @Prop({ reflect: true })
    public formatNumber = true;

    /**
     * Defines which numeric values are valid and the increment/decrement interval.
     * For example, `step={0.1}` allows decimals and steps by 0.1.
     * Set to `'any'` to allow any numeric value.
     * Only applies when `type` is `number`.
     */
    @Prop({ reflect: true })
    public step: number | 'any' = 'any';

    /**
     * Maximum allowed value if input type is `number`.
     */
    @Prop({ reflect: true })
    public max: number;

    /**
     * Minimum allowed value if input type is `number`.
     */
    @Prop({ reflect: true })
    public min: number;

    /**
     * Maximum length of the value if type is `password`, `search`, `tel`,
     * `text`, `url`, or `urlAsText`.
     */
    @Prop({ reflect: true })
    public maxlength: number;

    /**
     * Minimum length of the value if type is `password`, `search`, `tel`,
     * `text`, `url`, or `urlAsText`.
     */
    @Prop({ reflect: true })
    public minlength: number;

    /**
     * list of suggestions `value` can autocomplete to.
     */
    @Prop()
    public completions: string[] = [];

    /**
     * Defines the language for translations. Used for the message that a
     * screen reader speaks about the suggestions.
     *
     * Defaults to the `defaultLanguage` of `limel-config`, then to the language
     * of the page, then to English.
     */
    @Prop()
    public language?: Languages;

    /**
     * For inputs of type `email`, `tel`, `url`, and `urlAsText`, set this to
     * `true` to show a trailing icon with a `mailto:`,`tel:`, or normal link,
     * respectively. The default icon can be overridden using the `trailingIcon`
     * property.
     */
    @Prop({ reflect: true })
    public showLink = false;

    /**
     * The locale to use for formatting numbers.
     */
    @Prop({ reflect: true })
    public locale: string = globalConfig.defaultLocale;

    /**
     * Emitted when the input value is changed.
     */
    @Event()
    private change: EventEmitter<string>;

    /**
     * Emitted when `trailingIcon` or `leadingIcon` is set
     * and the icon is interacted with.
     */
    @Event()
    private action: EventEmitter<void>;

    @Element()
    private limelInputField: HTMLLimelInputFieldElement;

    @State()
    private isFocused: boolean = false;

    @State()
    private wasInvalid: boolean = false;

    @State()
    public showCompletions: boolean = false;

    @State()
    private suggestionsEngaged: boolean = false;

    private inputElement?: HTMLInputElement | HTMLTextAreaElement;
    private readonly suggestionsMessage = createLiveMessage(() =>
        this.getSuggestionsMessage()
    );
    private mdcTextField: MDCTextField;
    private completionsList: ListItem[] = [];
    private portalId: string;
    private helperTextId: string;
    private inputId: string;
    private labelElementId: string;

    private changeWaiting = false;

    constructor() {
        this.portalId = createRandomString();
        this.helperTextId = createRandomString();
        this.inputId = createRandomString();
        this.labelElementId = createRandomString();
    }

    public connectedCallback() {
        this.initialize();
    }

    public componentDidLoad() {
        this.initialize();
    }

    public componentDidRender() {
        this.pointAtSuggestionList();
        this.suggestionsMessage.update();
    }

    public disconnectedCallback() {
        if (this.mdcTextField) {
            this.mdcTextField.destroy();
        }

        this.restyleCompletionsDropDown.cancel();
        this.suggestionsMessage.update.cancel();
        window.removeEventListener('resize', this.layout);
        this.limelInputField.removeEventListener('focus', this.setFocus);
    }

    public componentDidUpdate() {
        if (this.invalid) {
            this.mdcTextField.valid = false;
        } else if (!this.wasInvalid) {
            // Reset MDC's internal validity once the consumer no longer
            // considers the field invalid and our own check hasn't
            // flagged it either.
            this.mdcTextField.valid = true;
        }

        this.mdcTextField.disabled = this.disabled;
    }

    /**
     * Returns the start position of the current text selection.
     * Returns `null` if the input element is not available or if
     * the input type does not support selection (e.g., `number`).
     */
    @Method()
    public async getSelectionStart(): Promise<number | null> {
        try {
            return this.inputElement?.selectionStart ?? null;
        } catch {
            // Some input types (e.g., number) throw InvalidStateError
            return null;
        }
    }

    /**
     * Returns the end position of the current text selection.
     * Returns `null` if the input element is not available or if
     * the input type does not support selection (e.g., `number`).
     */
    @Method()
    public async getSelectionEnd(): Promise<number | null> {
        try {
            return this.inputElement?.selectionEnd ?? null;
        } catch {
            // Some input types (e.g., number) throw InvalidStateError
            return null;
        }
    }

    /**
     * Returns the direction of the current text selection.
     * Can be `'forward'`, `'backward'`, or `'none'`.
     * Returns `null` if the input element is not available or if
     * the input type does not support selection (e.g., `number`).
     */
    @Method()
    public async getSelectionDirection(): Promise<
        'forward' | 'backward' | 'none' | null
    > {
        try {
            return this.inputElement?.selectionDirection ?? null;
        } catch {
            // Some input types (e.g., number) throw InvalidStateError
            return null;
        }
    }

    public render() {
        const properties = this.getAdditionalProps();
        properties.id = this.inputId;
        if (this.label) {
            properties['aria-labelledby'] = this.labelElementId;
        } else if (this.placeholder) {
            properties['aria-label'] = this.placeholder;
        }

        properties.class = 'mdc-text-field__input';
        properties.ref = this.setInputElement;
        properties.onInput = this.handleInput;
        properties.onChange = this.handleChange;
        properties.onFocus = this.onFocus;
        properties.onBlur = this.onBlur;
        properties.required = this.required;
        properties.readonly = this.readonly;
        properties.disabled = this.disabled;

        if (this.hasHelperText()) {
            properties['aria-describedby'] = this.helperTextId;
        }

        if (this.isInvalid()) {
            properties['aria-invalid'] = 'true';
        }

        if (this.isCombobox()) {
            properties.role = 'combobox';
            properties['aria-autocomplete'] = 'list';
            properties['aria-haspopup'] = 'listbox';
            properties['aria-expanded'] = String(
                this.suggestionsEngaged && this.isSuggestionListOpen()
            );
        }

        return (
            <Host>
                <limel-notched-outline
                    labelId={this.inputId}
                    labelElementId={this.labelElementId}
                    label={this.label}
                    required={this.required}
                    invalid={this.invalid || this.isInvalid()}
                    disabled={this.disabled}
                    readonly={this.readonly}
                    hasValue={!!this.value}
                    hasLeadingIcon={!!this.leadingIcon}
                >
                    <label slot="content" class={this.getContainerClassList()}>
                        {this.renderLeadingIcon()}
                        {this.renderPrefix()}
                        {this.renderFormattedNumber()}
                        {this.renderInput(properties)}
                        {this.renderSuffix()}
                        {this.renderTextarea(properties)}
                        {this.renderTrailingLinkOrButton()}
                    </label>
                </limel-notched-outline>
                {this.renderHelperLine()}
                {this.renderAutocompleteList()}
                {this.renderSuggestionsMessage()}
            </Host>
        );
    }

    @Watch('value')
    protected valueWatcher(newValue: string) {
        if (!this.mdcTextField || this.changeWaiting) {
            return;
        }

        if (
            this.type === 'number' &&
            this.isFocused &&
            Number(newValue) === Number(this.mdcTextField.value)
        ) {
            return;
        }

        if (newValue !== this.mdcTextField.value) {
            this.mdcTextField.value = newValue || '';
        }

        if (this.wasInvalid) {
            this.validate();
        }
    }

    @Watch('completions')
    protected completionsWatcher() {
        this.mapCompletions();
    }

    private initialize = () => {
        const element =
            this.limelInputField.shadowRoot.querySelector('.mdc-text-field');
        if (!element) {
            return;
        }

        this.mdcTextField = new MDCTextField(element);
        if (this.value) {
            this.mdcTextField.value = this.value;
        }

        if (this.invalid) {
            this.mdcTextField.valid = false;
        }

        this.mapCompletions();

        window.addEventListener('resize', this.layout, { passive: true });
        this.limelInputField.addEventListener('focus', this.setFocus);
    };

    private mapCompletions = () => {
        this.completionsList = [...this.completions].map((item) => {
            return { text: item };
        });
    };

    private setFocus = () => {
        this.mdcTextField.focus();
    };

    private getContainerClassList = () => {
        const classList = {
            'mdc-text-field': true,
            'mdc-text-field--outlined': true,
            'mdc-text-field--invalid': this.isInvalid(),
            'mdc-text-field--disabled': this.disabled,
            'lime-text-field--readonly': this.readonly,
            'mdc-text-field--required': this.required,
            'lime-text-field--empty': this.isEmpty(),
            'lime-has-prefix': this.hasPrefix(),
            'lime-has-suffix': this.hasSuffix(),
        };

        if (this.type === 'textarea') {
            classList['mdc-text-field--textarea'] = true;
        } else {
            classList['mdc-text-field--with-leading-icon'] = !!this.leadingIcon;
            classList['mdc-text-field--with-trailing-icon'] =
                !!this.getTrailingIcon();
        }

        return classList;
    };

    private isEmpty = () => {
        if (this.type === 'number' && this.inputElement?.validity.badInput) {
            return false;
        }

        return !this.getCurrentValue();
    };

    private getCurrentValue = () => {
        if (this.changeWaiting && this.inputElement) {
            return this.inputElement.value;
        }

        return this.value;
    };

    private renderInput = (
        properties: JSXBase.InputHTMLAttributes<HTMLInputElement>
    ) => {
        if (this.type === 'textarea') {
            return;
        }

        const type = this.type === 'urlAsText' ? 'text' : this.type;

        return (
            <input
                {...properties}
                type={type}
                pattern={this.pattern}
                onWheel={this.handleWheel}
                onKeyDown={this.onKeyDown}
                placeholder={this.getPlaceholder()}
            />
        );
    };

    private renderTextarea = (
        properties: JSXBase.TextareaHTMLAttributes<HTMLTextAreaElement>
    ) => {
        if (this.type !== 'textarea') {
            return;
        }

        return (
            <span class="mdc-text-field__resizer">
                <textarea
                    {...properties}
                    placeholder={this.getPlaceholder()}
                ></textarea>
            </span>
        );
    };

    private readonly getPlaceholder = () => {
        if (this.readonly) {
            return;
        }

        return this.placeholder;
    };

    private layout = () => {
        this.mdcTextField?.layout();
        this.restyleCompletionsDropDown();
    };

    private restyleCompletionsDropDown = debounce(() => {
        const stateOfShowCompletions = this.showCompletions;
        this.showCompletions = false;
        requestAnimationFrame(() => {
            this.showCompletions = stateOfShowCompletions;
        });
    }, RESIZE_HANDLER_DEBOUNCE_TIMEOUT);

    private getAdditionalProps = () => {
        const props: any = {};

        if (this.type === 'number') {
            props.step = this.step;
        }

        // eslint-disable-next-line unicorn/prefer-number-is-safe-integer -- integers beyond the safe range must still be applied
        if (this.type === 'number' && Number.isInteger(this.min)) {
            props.min = this.min;
        }

        // eslint-disable-next-line unicorn/prefer-number-is-safe-integer -- integers beyond the safe range must still be applied
        if (this.type === 'number' && Number.isInteger(this.max)) {
            props.max = this.max;
        }

        if (this.minlength) {
            props.minlength = this.minlength;
        }

        if (this.maxlength) {
            props.maxlength = this.maxlength;
        }

        return props;
    };

    private onFocus = () => {
        this.isFocused = true;
        if (!this.showCompletions) {
            this.suggestionsEngaged = false;
        }

        this.showCompletions = true;
    };

    private onBlur = () => {
        this.isFocused = false;
        this.validate();
        this.changeEmitter.flush();
    };

    private get validationMessage(): string {
        if (this.isInvalid() && !this.invalid) {
            return this.inputElement?.validationMessage || '';
        }

        return '';
    }

    private hasHelperText = () => {
        return !!(this.helperText ?? this.validationMessage);
    };

    private hasHelperLine = () => {
        return this.maxlength > 0 || this.hasHelperText();
    };

    private renderHelperLine = () => {
        if (!this.hasHelperLine()) {
            return;
        }

        const text: string = this.getCurrentValue() || '';
        const length = text.length;

        return (
            <limel-helper-line
                helperTextId={this.helperTextId}
                helperText={this.helperText ?? this.validationMessage}
                length={length}
                maxLength={this.maxlength}
                invalid={this.isInvalid()}
            />
        );
    };

    private renderSuffix = () => {
        if (!this.hasSuffix() || this.type === 'textarea') {
            return;
        }

        const classList = {
            'mdc-text-field__affix': true,
            'mdc-text-field__affix--suffix': true,
        };

        return <span class={classList}>{this.suffix}</span>;
    };

    private hasSuffix = () => {
        return this.suffix !== null && this.suffix !== undefined;
    };

    private renderPrefix = () => {
        if (!this.hasPrefix() || this.type === 'textarea') {
            return;
        }

        const classList = {
            'mdc-text-field__affix': true,
            'mdc-text-field__affix--prefix': true,
        };

        return <span class={classList}>{this.prefix}</span>;
    };

    private hasPrefix = () => {
        return this.prefix !== null && this.prefix !== undefined;
    };

    private isInvalid = () => {
        if (this.readonly) {
            // A readonly field can never be invalid.
            return false;
        }

        if (this.invalid) {
            // `this.invalid` is set by the consumer. If the consumer explicitly
            // told us to consider the field invalid, we consider it invalid
            // regardless of what our internal validation thinks, and regardless
            // of whether the field has been modified.
            return true;
        }

        return this.wasInvalid;
    };

    private validate = () => {
        if (this.readonly || this.invalid) {
            this.wasInvalid = false;

            return;
        }

        if (this.inputElement) {
            this.wasInvalid = !this.inputElement.checkValidity();
        }
    };

    private setInputElement = (
        element?: HTMLInputElement | HTMLTextAreaElement
    ) => {
        if (element) {
            this.inputElement = element;
        }
    };

    private renderLeadingIcon = () => {
        if (this.type === 'textarea') {
            return;
        }

        if (this.leadingIcon) {
            return (
                <i class="material-icons mdc-text-field__icon mdc-text-field__icon--leading">
                    <limel-icon name={this.leadingIcon} />
                </i>
            );
        }
    };

    private renderTrailingLinkOrButton = () => {
        if (this.type === 'textarea') {
            return;
        }

        const trailingIcon = this.getTrailingIcon();

        if (!this.isInvalid() && this.hasLink()) {
            return this.renderLinkIcon(this.getLink(), trailingIcon);
        }
        if (trailingIcon) {
            return this.renderTrailingIcon(trailingIcon);
        }
    };

    private hasLink = () => {
        return (
            this.showLink &&
            ['email', 'tel', 'url', 'urlAsText'].includes(this.type)
        );
    };

    private getLink = () => {
        const props: LinkProperties = { href: '' };
        switch (this.type) {
            case 'email': {
                props.href = `mailto:${this.value}`;
                break;
            }
            case 'tel': {
                props.href = `tel:${this.value}`;
                break;
            }
            default: {
                props.href = getHref(this.value);
                props.target = getTarget(this.value);
                props.rel = getRel(props.target);
            }
        }

        return props;
    };

    private renderLinkIcon = (linkProps: LinkProperties, icon: IconName) => {
        // If the trailing icon uses the class `mdc-text-field__icon--trailing`,
        // MDC attaches a click handler to it, which apparently runs
        // `preventDefault()` on the event. For links, we don't want that,
        // so instead of `mdc-text-field__icon--trailing`, we use our own class
        // `lime-trailing-icon-for-link`, which uses all the same styling. /Ads
        return (
            <a
                {...linkProps}
                class="material-icons mdc-text-field__icon lime-trailing-icon-for-link"
                tabindex={this.disabled || this.isEmpty() ? '-1' : '0'}
                role="button"
            >
                <limel-icon name={icon} />
            </a>
        );
    };

    private renderTrailingIcon = (icon: IconName) => {
        if (this.isInvalid()) {
            return (
                <i
                    key="invalid"
                    class="material-icons mdc-text-field__icon invalid-icon"
                >
                    <limel-icon name={icon} />
                </i>
            );
        }

        return (
            <i
                key="action"
                class="material-icons mdc-text-field__icon mdc-text-field__icon--trailing"
                tabIndex={0}
                role="button"
                onKeyDown={this.handleIconKeyPress}
                onClick={this.handleIconClick}
            >
                <limel-icon name={icon} />
            </i>
        );
    };

    private getTrailingIcon = () => {
        if (this.isInvalid()) {
            return 'high_importance';
        }

        if (this.trailingIcon) {
            return this.trailingIcon;
        }

        if (this.showLink && this.type === 'email') {
            return 'filled_message';
        }

        if (this.showLink && this.type === 'tel') {
            return 'phone';
        }

        if (
            this.showLink &&
            (this.type === 'url' || this.type === 'urlAsText')
        ) {
            return 'external_link';
        }
    };

    private renderFormattedNumber = () => {
        if (this.type !== 'number') {
            return;
        }

        let renderValue = this.value;
        if (this.formatNumber && this.value) {
            renderValue = new Intl.NumberFormat(this.locale).format(
                Number(this.value)
            );
            if (renderValue === 'NaN') {
                return;
            }
        }

        return (
            <span
                class="lime-formatted-input lime-looks-like-input-value"
                aria-hidden={this.readonly ? 'true' : undefined}
            >
                {renderValue}
            </span>
        );
    };

    private onKeyDown = (event: KeyboardEvent): void => {
        if (event.key === ESCAPE) {
            this.closeListWithEscape(event);

            return;
        }

        const isTab =
            event.key === TAB &&
            !event.altKey &&
            !event.metaKey &&
            !event.ctrlKey;

        if (isTab) {
            this.showCompletions = false;

            return;
        }

        const wasOpen = this.isSuggestionListOpen();
        this.showCompletions = true;
        this.suggestionsEngaged = true;
        if (event.key === ARROW_DOWN || event.key === ARROW_UP) {
            this.moveIntoList(event, wasOpen);
        }
    };

    private readonly moveIntoList = (
        event: KeyboardEvent,
        wasOpen: boolean
    ) => {
        if (!this.isSuggestionListOpen()) {
            return;
        }

        event.preventDefault();
        const position = event.key === ARROW_DOWN ? 'first' : 'last';
        if (wasOpen) {
            this.getListOption(position)?.focus();

            return;
        }

        this.focusOptionWhenShown(position);
    };

    private readonly getListOption = (position: 'first' | 'last') => {
        const list = document.querySelector(` #${this.portalId} limel-list`);

        return list?.shadowRoot.querySelector<HTMLElement>(
            `.mdc-deprecated-list-item:${position}-child`
        );
    };

    private readonly focusOptionWhenShown = (position: 'first' | 'last') => {
        let frames = 0;
        const focusOption = () => {
            const option = this.getListOption(position);
            if (option?.getClientRects().length > 0) {
                option.focus();

                return;
            }

            frames += 1;
            if (frames < MAX_FRAMES_TO_WAIT_FOR_LIST) {
                requestAnimationFrame(focusOption);
            }
        };

        requestAnimationFrame(focusOption);
    };

    private readonly closeListWithEscape = (event: KeyboardEvent) => {
        if (!this.isSuggestionListOpen()) {
            return;
        }

        event.preventDefault();
        event.stopPropagation();
        this.showCompletions = false;
    };

    private handleCompletionChange = (
        event: LimelListCustomEvent<ListItem>
    ) => {
        event.stopPropagation();
        if (!event.detail) {
            return;
        }

        this.showCompletions = false;

        /*
         This change event doesn't need to be debounced in itself, but we want
         to make absolutely sure that an earlier change event that *has* been
         debounced doesn't emit after this one. Therefore, we run this through
         the same debounced emitter function. /Ads
         */
        this.changeEmitter(event.detail.text);
        this.changeEmitter.flush();
    };

    private readonly hasSuggestions = (): boolean => {
        return (
            !this.readonly &&
            this.type !== 'textarea' &&
            this.completions.length > 0
        );
    };

    private readonly isCombobox = (): boolean => {
        return this.hasSuggestions() && TEXT_INPUT_TYPES.has(this.type);
    };

    private readonly isSuggestionListOpen = (): boolean => {
        return (
            this.hasSuggestions() &&
            this.showCompletions &&
            this.filterCompletions(this.getCurrentValue()).length > 0
        );
    };

    private readonly pointAtSuggestionList = () => {
        if (!this.inputElement) {
            return;
        }

        setControlledElement(
            this.inputElement,
            this.isCombobox() ? this.portalId : null
        );
    };

    private readonly renderSuggestionsMessage = () => {
        if (!this.isCombobox()) {
            return;
        }

        return (
            <span
                class="suggestions-message"
                aria-live="polite"
                ref={this.suggestionsMessage.setElement}
            />
        );
    };

    private readonly getSuggestionsMessage = (): string => {
        if (!this.isSuggestionListOpen()) {
            return '';
        }

        return translate.get('suggestions.available', this.language, {
            count: this.filterCompletions(this.getCurrentValue()).length,
        });
    };

    private renderAutocompleteList = () => {
        if (!this.hasSuggestions()) {
            return;
        }

        const dropdownZIndex = getComputedStyle(
            this.limelInputField
        ).getPropertyValue('--dropdown-z-index');

        return (
            <limel-portal
                visible={this.showCompletions}
                containerId={this.portalId}
                inheritParentWidth={true}
                containerStyle={{ 'z-index': dropdownZIndex }}
            >
                <limel-menu-surface
                    open={this.showCompletions}
                    allowClicksElement={this.limelInputField}
                    style={{
                        '--menu-surface-width': '100%',
                        'max-height': 'inherit',
                        display: 'flex',
                    }}
                    onDismiss={this.handleCloseMenu}
                >
                    {this.renderListResult()}
                </limel-menu-surface>
            </limel-portal>
        );
    };

    private renderListResult = () => {
        const filteredCompletions: ListItem[] = this.filterCompletions(
            this.getCurrentValue()
        );
        if (!filteredCompletions || filteredCompletions.length === 0) {
            return null;
        }

        return (
            <limel-list
                accessibleLabel={this.label || this.placeholder}
                onChange={this.handleCompletionChange}
                onKeyDown={this.handleKeyDownInDropdown}
                type="selectable"
                items={filteredCompletions}
            />
        );
    };

    private handleKeyDownInDropdown = (event: KeyboardEvent) => {
        if (event.key === ESCAPE) {
            event.preventDefault();
            event.stopPropagation();
            this.setFocus();
            this.showCompletions = false;

            return;
        }

        if (event.key === ARROW_UP && this.isKeyPressedOnFirstOption(event)) {
            event.preventDefault();
            this.setFocus();

            return;
        }

        if ([TAB, ENTER].includes(event.key) || isTextEditingKey(event)) {
            this.setFocus();
        }
    };

    private readonly isKeyPressedOnFirstOption = (
        event: KeyboardEvent
    ): boolean => {
        const list = event.currentTarget as HTMLLimelListElement;
        const firstOption = list.shadowRoot.querySelector(
            '.mdc-deprecated-list-item'
        );

        return !!firstOption && event.composedPath().includes(firstOption);
    };

    private handleCloseMenu = () => {
        this.showCompletions = false;
    };

    private filterCompletions = (filter: string) => {
        if (!filter) {
            return this.completionsList;
        }

        return this.completionsList.filter((completion) =>
            completion.text.toLowerCase().includes(filter.toLowerCase())
        );
    };

    private handleInput = (event) => {
        event.stopPropagation();
        let value = event.target.value;

        if (this.type === 'number') {
            if (!value && event.data) {
                event.stopPropagation();

                return;
            }

            if (value) {
                value = Number(value);
            }
        }

        this.changeWaiting = true;
        this.changeEmitter(value);
    };

    private changeEmitter = debounce((value: string) => {
        this.change.emit(value);
        this.changeWaiting = false;
    }, CHANGE_EVENT_DEBOUNCE_TIMEOUT);

    private handleChange = (event: Event) => {
        event.stopPropagation();
        this.changeEmitter.flush();
    };

    private handleIconClick = () => {
        this.action.emit();
    };

    private handleIconKeyPress = (event: KeyboardEvent) => {
        const isEnter = event.key === ENTER;
        const isSpace = event.key === SPACE;

        if (isSpace || isEnter) {
            this.action.emit();
        }
    };

    private handleWheel = () => {
        // This empty event handler is here to circumvent a bug.
        // In some browsers (Chrome for example), hovering the input with
        // the input focused, and scrolling, will both change the value
        // AND scroll the page. We would prefer to never change the value
        // on scroll, instead always scrolling the page, but since we
        // haven't found a way to do that, this is the next best thing, as
        // it prevents the page from being scrolled, but only in the
        // circumstances when the value is changed by the scrolling.
        // Please test THOROUGHLY if you remove this event handler 😄
    };
}
