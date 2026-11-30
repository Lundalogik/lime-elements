import { Chip, ChipType } from '../chip-set/chip.types';
import { Languages } from '../date-picker/date.types';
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
import { handleKeyboardEvent } from './chip-set-input-helpers';
import translate from '../../global/translations';
import { getHref, getTarget } from '../../util/link-helper';
import { isEqual } from 'lodash-es';
import { LimelChipCustomEvent } from '../../components';
import { createRandomString } from '../../util/random-string';
import { setControlledElement } from '../../util/controlled-element';
import { IconName } from '../../global/shared-types/icon.types';

type ChipAnnotatedEvent = Event & { Lime: { chip: Chip } };

function isChipAnnotatedEvent(
    event: Event | undefined
): event is ChipAnnotatedEvent {
    return !!(event as ChipAnnotatedEvent | undefined)?.Lime?.chip;
}

/**
 * :::note
 * **Regarding `click` and `interact` events:**
 *
 * The `interact` event is emitted when a chip is interacted with, and is
 * the recommended way to listen for chip interactions.
 *
 * However, if you need to handle clicks differently depending on which chip
 * was clicked, or whether the click was on a chip or elsewhere, you need to
 * listen to the native `click` event instead.
 *
 * Native `click` events are passed through, and if the click came from
 * a chip, the chip object is available in the event object under
 * `<event object>.Lime.chip`.
 *
 * Example usage:
 * ```ts
 * private handleClick(event: Event) {
 *     if (event && 'Lime' in event && (event.Lime as any).chip) {
 *         if ((event.Lime as { chip: Chip }).chip.href) {
 *             // Chip has href, so let the browser open the link.
 *             return;
 *         }
 *         // handle click on chip without href
 *     } else {
 *         // handle click elsewhere
 *     }
 * }
 * ```
 * :::
 *
 * @exampleComponent limel-example-chip-set-basic
 * @exampleComponent limel-example-chip-set-choice
 * @exampleComponent limel-example-chip-set-filter
 * @exampleComponent limel-example-chip-set-filter-badge
 * @exampleComponent limel-example-chip-set-input
 * @exampleComponent limel-example-chip-set-invalid-chips
 * @exampleComponent limel-example-chip-set-progress
 * @exampleComponent limel-example-chip-set-input-type-with-menu-items
 * @exampleComponent limel-example-chip-set-input-type-text
 * @exampleComponent limel-example-chip-set-input-type-search
 * @exampleComponent limel-example-chip-set-input-non-removable
 * @exampleComponent limel-example-chip-icon-color
 * @exampleComponent limel-example-chip-set-image
 * @exampleComponent limel-example-chip-set-composite
 */
@Component({
    tag: 'limel-chip-set',
    shadow: { delegatesFocus: true },
    styleUrl: 'chip-set.scss',
})
export class ChipSet {
    /**
     * List of chips for the set
     */
    @Prop()
    public value: Chip[] = [];

    /**
     * Type of chip set
     *
     * - `choice` renders a set of selectable chips where only one is selectable. The `removable` property is ignored
     * - `filter` renders a set of selectable chips where all are selectable.
     * - `input` renders a set of chips that can be used in conjunction with an input field
     *
     * If no type is set, a basic set of chips without additional functionality will be rendered
     */
    @Prop({ reflect: true })
    public type?: 'choice' | 'filter' | 'input';

    /**
     * Label for the chip-set
     */
    @Prop({ reflect: true })
    public label: string;

    /**
     * Optional helper text to display below the chipset.
     * When type is `input`, the helper text is displayed below the
     * input field when it has focus.
     * When type is not `input`, the helper text is always displayed
     * if the device is touch screen; otherwise it is shown when chip-set
     * is hovered or focused using keyboard navigation.
     */
    @Prop({ reflect: true })
    public helperText: string;

    /**
     * True if the chip set should be disabled
     */
    @Prop({ reflect: true })
    public disabled: boolean = false;

    /**
     * For chip-sets of type `input`, set to `true` to disable adding and
     * removing chips, but allow interaction with existing chips in the set.
     * For any other types, setting either `readonly` or `disabled` disables
     * the chip-set.
     */
    @Prop({ reflect: true })
    public readonly: boolean = false;

    /**
     * Set to `true` to indicate that the current value of the input field is
     * invalid.
     */
    @Prop({ reflect: true })
    public invalid = false;

    /**
     * For chip-sets of type `input`. Value to use for the `type` attribute on the
     * input field inside the chip-set.
     */
    @Prop({ reflect: true })
    public inputType: 'search' | 'text' = 'text';

    /**
     * For chip-sets of type `input`. Limits the maximum number of chips.
     * When the value is `0` or not set, no limit is applied.
     */
    @Prop({ reflect: true })
    public maxItems: number;

    /**
     * True if the control requires a value
     */
    @Prop({ reflect: true })
    public required: boolean = false;

    /**
     * The id of the list of suggestions that the input of a chip set of the
     * type `input` opens. Used by `limel-picker`.
     *
     * @private
     */
    @Prop()
    public suggestionListId?: string;

    /**
     * Whether the list of suggestions is open. Used by `limel-picker`.
     *
     * @private
     */
    @Prop()
    public suggestionListOpen?: boolean;

    /**
     * Search label to display when type is `input` and component is in search mode.
     * It is not shown when the chip set is `readonly`.
     *
     * When there is no `label`, it also names the input for assistive technology.
     */
    @Prop({ reflect: true })
    public searchLabel: string;

    /**
     * Whether the input field should be emptied when the chip-set loses focus.
     */
    @Prop({ reflect: true })
    public emptyInputOnBlur: boolean = true;

    /**
     * Whether the input field should be emptied when the set of chips
     * changes (i.e. when the `value` prop is updated — a chip is added,
     * removed, or the array is replaced).
     *
     * Defaults to `true`, which is the right behavior for a standalone
     * input chip-set where the typed text *becomes* the next chip on
     * <kbd>Enter</kbd>. The input is then cleared to make room for the
     * next chip, and help user type a new keyword from scratch.
     *
     * Set to `false` when the input is a search query over an external
     * suggestion list and the consumer decides when the keyword has served
     * its purpose, clearing it itself via `emptyInput()`, as
     * `limel-picker` does.
     */
    @Prop({ reflect: true })
    public emptyInputOnChange: boolean = true;

    /**
     * Whether the "Clear all" buttons should be shown
     */
    @Prop()
    public clearAllButton: boolean = true;

    /**
     * For chip-sets of type `input`. When the value is null, no leading icon is used.
     * Leading icon to show to the far left in the text field
     */
    @Prop({ reflect: true })
    public leadingIcon: IconName = null;

    /**
     * For chip-set of type `input`. Sets delimiters between chips.
     */
    @Prop({ reflect: true })
    public delimiter: string = null;

    /**
     * For chip-set of type `input`, defines whether the input field should have autocomplete enabled.
     * Read more about the `autocomplete` attribute
     * [here](https://developer.mozilla.org/en-US/docs/Web/HTML/Attributes/autocomplete).
     */
    @Prop({ reflect: true })
    public autocomplete: string = 'off';

    /**
     * Defines the language for translations.
     * Will translate the translatable strings on the components. For example, the clear all chips label.
     *
     * Defaults to the `defaultLanguage` of `limel-config`, then to the language
     * of the page, then to English.
     */
    @Prop()
    public language?: Languages;

    /**
     * Dispatched when a chip is interacted with
     */
    @Event()
    private readonly interact: EventEmitter<Chip>;

    /**
     * Dispatched when a chip is selected/deselected
     */
    @Event()
    private readonly change: EventEmitter<Chip | Chip[]>;

    /**
     * Emitted when an input chip set has received focus and editing in the text field has started
     */
    @Event()
    private readonly startEdit: EventEmitter<void>;

    /**
     * Emitted when an input chip set has lost focus and editing in the text field has ended
     */
    @Event()
    private readonly stopEdit: EventEmitter<void>;

    /**
     * Dispatched when the input is changed for type `input`
     */
    @Event()
    private readonly input: EventEmitter<string>;

    @Element()
    private readonly host: HTMLLimelChipSetElement;

    @State()
    private editMode: boolean = false;

    @State()
    private textValue: string = '';

    @State()
    private blurred: boolean = false;

    @State()
    private inputChipIndexSelected: number = null;

    @State()
    private selectedChipIds: Array<string | number>;

    private mdcTextField: MDCTextField;
    private readonly handleKeyDown = handleKeyboardEvent;
    private labelId: string;
    private helperTextId: string;

    constructor() {
        this.labelId = createRandomString();
        this.helperTextId = createRandomString();
        this.renderChip = this.renderChip.bind(this);
        this.renderInputChip = this.renderInputChip.bind(this);
        this.isFull = this.isFull.bind(this);
        this.handleTextFieldFocus = this.handleTextFieldFocus.bind(this);
        this.handleInputBlur = this.handleInputBlur.bind(this);
        this.handleTextInput = this.handleTextInput.bind(this);
        this.inputFieldOnChange = this.inputFieldOnChange.bind(this);
        this.handleKeyDown = this.handleKeyDown.bind(this);
        this.inputHidden = this.inputHidden.bind(this);
        this.handleDeleteAllIconClick =
            this.handleDeleteAllIconClick.bind(this);
        this.renderDelimiter = this.renderDelimiter.bind(this);
    }

    public connectedCallback() {
        this.initialize();
    }

    private initialize() {
        if (this.value.length > 0) {
            this.selectedChipIds = this.value
                .filter((chip) => chip.selected)
                .map((chip) => chip.id);
        }
    }

    /**
     * Used to find out whether the chip-set is in edit mode.
     *
     * @returns `true` if the chip-set is in edit mode, `false` otherwise.
     */
    @Method()
    public async getEditMode(): Promise<boolean> {
        return this.editMode;
    }

    /**
     * Used to set focus to the chip-set input field.
     *
     * @param emptyInput - if `true`, any text in the input is discarded
     * @returns does not return anything, but methods have to be async
     */
    @Method()
    public async setFocus(emptyInput: boolean = false) {
        if (this.disabled || this.readonly) {
            return;
        }

        this.editMode = true;
        if (emptyInput) {
            this.textValue = '';
        }

        this.host.shadowRoot.querySelector('input').focus();
        this.startEdit.emit();
    }

    /**
     * Used to empty the input field. Used in conjunction with `emptyInputOnBlur` to let the
     * consumer control when the input is emptied.
     *
     * @returns does not return anything, but methods have to be async
     */
    @Method()
    public async emptyInput() {
        this.syncEmptyInput();
    }

    public componentDidLoad() {
        this.triggerIconColorWarning(this.value);

        if (this.type === 'input') {
            this.mdcTextField = new MDCTextField(
                this.host.shadowRoot.querySelector('.mdc-text-field')
            );
        }
    }

    public componentDidRender() {
        const input = this.host.shadowRoot.querySelector('input');
        if (input) {
            setControlledElement(input, this.suggestionListId ?? null);
        }
    }

    public componentDidUpdate() {
        const input = this.host.shadowRoot.querySelector('input');
        if (input && this.editMode) {
            input.focus();
        }
    }

    public disconnectedCallback() {
        if (this.mdcTextField) {
            this.mdcTextField.destroy();
        }
    }

    public render() {
        const classes = {
            'mdc-chip-set': true,
            'mdc-text-field--with-trailing-icon': true,
            disabled: this.disabled || this.readonly,
        };

        if (this.type) {
            classes[`mdc-chip-set--${this.type}`] = true;
        }

        if (this.type === 'input') {
            Object.assign(classes, {
                'mdc-text-field': true,
                'mdc-text-field--outlined': true,
                'mdc-chip-set--input': true,
                'lime-text-field--readonly': this.readonly,
                'has-chips': this.value.length > 0,
                'has-leading-icon': this.leadingIcon !== null,
                'has-clear-all-button': this.clearAllButton,
            });
        }

        const value = this.getValue();

        return (
            <Host>
                <limel-notched-outline
                    labelId={this.labelId}
                    label={this.label}
                    required={this.required}
                    invalid={this.isOutlineInvalid()}
                    disabled={this.disabled}
                    readonly={this.readonly}
                    hasValue={!!this.value?.length}
                    hasLeadingIcon={!!this.leadingIcon}
                    hasFloatingLabel={this.floatLabelAbove()}
                >
                    <div
                        slot="content"
                        {...this.getContentProps()}
                        class={classes}
                    >
                        {this.renderContent(value)}
                    </div>
                </limel-notched-outline>
                {this.renderHelperLine()}
            </Host>
        );
    }

    private getContentProps() {
        if (this.type === 'input') {
            return {
                onClick: this.handleTextFieldFocus,
            };
        }

        return {
            role: 'grid',
            'aria-describedby': this.getDescribedBy(),
        };
    }

    private getDescribedBy() {
        return this.helperText ? this.helperTextId : undefined;
    }

    private renderContent = (value: Chip[]) => {
        if (this.type === 'input') {
            return this.renderInputChips();
        }

        return value.map(this.renderChip);
    };

    private readonly getValue = () => {
        return this.value.map((chip) => ({
            ...chip,
            ...(this.type && {
                selected: this.selectedChipIds.includes(chip.id),
            }),
        }));
    };

    @Watch('readonly')
    protected handleReadonlyChange(isReadonly: boolean) {
        if (isReadonly) {
            this.endEditing();

            return;
        }

        const input = this.host.shadowRoot.querySelector('input');
        if (
            this.disabled ||
            !input ||
            this.host.shadowRoot.activeElement !== input
        ) {
            return;
        }

        this.editMode = true;
        this.startEdit.emit();
    }

    private endEditing() {
        if (!this.editMode) {
            return;
        }

        this.editMode = false;
        this.inputChipIndexSelected = null;
        this.stopEdit.emit();
    }

    @Watch('value')
    protected handleChangeChips(newValue: Chip[], oldValue: Chip[]) {
        if (isEqual(newValue, oldValue)) {
            return;
        }

        if (this.emptyInputOnChange) {
            this.syncEmptyInput();
        }
        this.initialize();
    }

    private renderInputChips() {
        return [
            this.value.map(this.renderInputChip),
            <input
                tabIndex={this.disabled ? -1 : 0}
                type={this.inputType}
                id={this.labelId}
                aria-describedby={this.getDescribedBy()}
                aria-invalid={this.isOutlineInvalid() ? 'true' : undefined}
                aria-required={this.required ? 'true' : undefined}
                disabled={this.disabled}
                class={{
                    'mdc-text-field__input': true,
                    hidden: this.inputHidden(),
                }}
                value={this.textValue}
                onBlur={this.handleInputBlur}
                onFocus={this.handleTextFieldFocus}
                onKeyDown={this.handleKeyDown}
                onInput={this.handleTextInput}
                // Some browsers emit a change event on input elements, we need to stop
                // that event from propagating since we are emitting our own change event
                onChange={this.inputFieldOnChange}
                placeholder={
                    this.readonly || this.isFull() ? '' : this.searchLabel
                }
                aria-label={this.label ? undefined : this.searchLabel}
                readonly={this.readonly || this.isFull()}
                autocomplete={this.autocomplete}
                {...this.getSuggestionListProps()}
            />,
            this.renderLeadingIcon(),
            this.renderClearAllChipsButton(),
        ];
    }

    private getSuggestionListProps() {
        if (!this.suggestionListId) {
            return {};
        }

        return {
            role: 'combobox',
            'aria-autocomplete': 'list',
            'aria-haspopup': 'listbox',
            'aria-expanded': String(!!this.suggestionListOpen),
        };
    }

    private readonly floatLabelAbove = () => {
        if (
            this.value.length > 0 ||
            this.editMode ||
            this.readonly ||
            this.textValue
        ) {
            return true;
        }
    };

    private isFull(): boolean {
        return !!this.maxItems && this.value.length >= this.maxItems;
    }

    private isOutlineInvalid() {
        return this.invalid || this.isInvalid();
    }

    private isInvalid() {
        if (this.readonly) {
            // A readonly field can never be invalid.
            return false;
        }

        if (this.invalid) {
            return true;
        }

        if (!this.required || !this.blurred) {
            return false;
        }

        return !this.value?.length;
    }

    private inputFieldOnChange(event) {
        event.stopPropagation();
    }

    /**
     * Enter edit mode when the text field receives focus. When editMode is true, the input element will be visible
     * @param event - The originating click or focus event, if any. When a
     * click originates from a chip body (marked by
     * {@link catchInputChipClicks} as `event.Lime.chip`), edit mode is
     * not entered: the chip's `interact` event is the consumer's signal
     * and the input should not steal focus alongside it.
     */
    private handleTextFieldFocus(event?: Event) {
        if (
            this.disabled ||
            this.readonly ||
            this.editMode ||
            isChipAnnotatedEvent(event)
        ) {
            return;
        }

        this.editMode = true;
        this.startEdit.emit();
    }

    /**
     * Exit edit mode when the input element loses focus. This makes sure the input element does not take up any
     * additional space when the user it not typing anything
     */
    private handleInputBlur() {
        if (this.readonly) {
            return;
        }

        if (this.emptyInputOnBlur) {
            this.syncEmptyInput();
        }

        this.editMode = false;
        this.blurred = true;
        this.inputChipIndexSelected = null;

        // This timeout is needed in order to let a new element receive focus
        setTimeout(() => {
            this.stopEdit.emit();
        }, 0);
    }

    private syncEmptyInput() {
        this.textValue = '';
    }

    private inputHidden() {
        if (this.editMode) {
            return this.isFull();
        }

        // Keep the input visible while it holds uncommitted text, so typed
        // content doesn't disappear when focus leaves (e.g. tabbing to a
        // sibling action).
        if (this.textValue) {
            return false;
        }

        // If there are chips in the picker, hide the input to avoid the input
        // being placed on a new line and adding ugly space beneath the chips.
        // If there are no chips, show the input, or the picker will look weird.
        return !!this.value?.length;
    }

    private handleTextInput(event) {
        event.stopPropagation();
        this.inputChipIndexSelected = null;
        this.textValue = event.target.value;
        this.input.emit(event.target.value?.trim());
    }

    private emitInteraction(chip: Chip) {
        this.interact.emit(chip);
    }

    private renderChip(chip: Chip) {
        const chipType: ChipType =
            this.type === 'filter' ? 'filter' : 'default';

        const chipProps = this.getChipProps(chip, chipType);

        return <limel-chip {...chipProps} />;
    }

    private readonly hasHelperText = () => {
        return this.helperText !== null && this.helperText !== undefined;
    };

    private readonly renderHelperLine = () => {
        const maxItems = this.maxItems === 1 ? undefined : this.maxItems;

        if (!maxItems && !this.hasHelperText()) {
            return;
        }

        return (
            <limel-helper-line
                length={this.value.length}
                maxLength={maxItems}
                helperText={this.helperText}
                helperTextId={this.helperTextId}
                invalid={this.isInvalid()}
            />
        );
    };

    private renderInputChip(chip: Chip, index: number, chips: Chip[]) {
        const chipProps = this.getChipProps(chip, 'default');
        const isLastChip = index === chips.length - 1;

        return [
            <limel-chip
                key={chip.id}
                class={{
                    'can-be-removed': this.inputChipIndexSelected === index,
                }}
                {...chipProps}
            />,
            !(isLastChip && this.inputHidden()) && this.renderDelimiter(),
        ];
    }

    private getChipProps(chip: Chip, chipType: ChipType) {
        const removable =
            this.type === 'input' && chip.removable !== false && !this.readonly;
        const readonly = this.readonly && this.type !== 'input';

        return {
            role: 'row',
            identifier: chip.id,
            text: chip.text,
            icon: chip.icon,
            image: chip.image,
            initials: chip.initials,
            badge: chip.badge,
            selected: chip.selected,
            disabled: this.disabled,
            loading: chip.loading,
            progress: chip.progress,
            invalid: chip.invalid,
            readonly: readonly,
            type: chipType,
            removable: removable,
            menuItems: chip.menuItems,
            language: this.language,
            onClick: this.catchInputChipClicks(chip),
            onRemove: this.handleRemoveChip,
            ...(chip.href && {
                link: {
                    href: getHref(chip.href),
                    target: getTarget(chip.href),
                },
            }),
        };
    }

    private readonly catchInputChipClicks = (chip: Chip) => (event: Event) => {
        /*
         * We need to add the `chip` to the event object so that the consumer
         * can get the chip object when the chip is clicked.
         * This is necessary for the consumer to be able to handle the click
         * event itself, based on which chip was clicked, or whether the click
         * was on a chip or elsewhere. The reason the consumer can't just look
         * at the event target is that that information is hidden by the
         * shadow DOM.
         *
         * See documentation for the `interact` event for more information.
         */
        (event as any).Lime = { chip: chip };

        if (this.isSelectableChip(chip)) {
            this.updateSelectedChipIds(chip);
            this.change.emit(chip);
        }

        this.emitInteraction(chip);
    };

    private isSelectableChip(chip: Chip): boolean {
        return this.type !== 'input' && 'selected' in chip;
    }

    private updateSelectedChipIds(chip: Chip): void {
        chip.selected = !chip.selected;
        const id = chip.id;
        if (this.type === 'choice') {
            this.updateChoiceTypeSelectedIds(id);
        } else {
            this.updateFilterTypeSelectedIds(id);
        }
    }

    private updateChoiceTypeSelectedIds(id: number | string): void {
        this.selectedChipIds = this.isChipSelected(id) ? [] : [id];
    }

    private isChipSelected(id: number | string): boolean {
        return this.selectedChipIds.includes(id);
    }

    private updateFilterTypeSelectedIds(id: number | string): void {
        if (this.isChipSelected(id)) {
            this.removeChipIdFromSelectedChipIds(id);
        } else {
            this.addChipIdToSelectedChipIds(id);
        }
    }

    private removeChipIdFromSelectedChipIds(id: number | string): void {
        this.selectedChipIds = this.selectedChipIds.filter(
            (chipId) => chipId !== id
        );
    }

    private addChipIdToSelectedChipIds(id: number | string): void {
        this.selectedChipIds = [...this.selectedChipIds, id];
    }

    private readonly handleRemoveChip = (
        event: LimelChipCustomEvent<string | number>
    ) => {
        this.removeChip(event.detail);
    };

    private readonly removeChip = (identifier: string | number) => {
        const newValue = this.value.filter((chip) => {
            return chip.id !== identifier;
        });
        this.change.emit(newValue);
    };

    private renderLeadingIcon() {
        if (!this.leadingIcon) {
            return;
        }

        return (
            <i class="mdc-text-field__icon search-icon">
                <limel-icon name={this.leadingIcon} />
            </i>
        );
    }

    private renderClearAllChipsButton() {
        if (this.disabled || this.readonly || !this.clearAllButton) {
            return;
        }

        if (this.value.every((chip) => chip.removable === false)) {
            // Nothing to clear if every chip is locked.
            return;
        }

        return (
            <a
                href=""
                onClick={this.handleDeleteAllIconClick}
                class="mdc-text-field__icon clear-all-button"
                tabindex="0"
                role="button"
                title={this.clearAllChipsLabel()}
                aria-label={this.clearAllChipsLabel()}
            />
        );
    }

    private readonly clearAllChipsLabel = (): string => {
        return translate.get('chip-set.clear-all', this.language);
    };

    private handleDeleteAllIconClick(event: Event) {
        event.preventDefault();
        const lockedChips = this.value.filter(
            (chip) => chip.removable === false
        );
        this.change.emit(lockedChips);
    }

    private renderDelimiter() {
        if (!this.delimiter) {
            return;
        }

        return <div class="delimiter">{this.delimiter}</div>;
    }

    private triggerIconColorWarning(value: Chip[]) {
        for (const chip of value) {
            if (
                chip.icon &&
                (chip.iconFillColor ||
                    chip.iconBackgroundColor ||
                    chip.iconTitle)
            ) {
                console.warn(
                    "The `iconFillColor`, `iconBackgroundColor`, and `iconTitle` props are deprecated now! Use the new `Icon` interface and instead of `iconColor: 'color-name', `iconBackgroundColor: 'color-name', and `iconTitle: 'title'`, write `icon { name: 'icon-name', color: 'color-name', backgroundColor: 'color-name', title: 'title' }`."
                );
            }
        }
    }
}
