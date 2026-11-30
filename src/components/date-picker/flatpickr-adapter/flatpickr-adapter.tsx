import {
    Component,
    Event,
    EventEmitter,
    h,
    Host,
    Method,
    Prop,
    Watch,
} from '@stencil/core';
import { DateType, Languages } from '../../date-picker/date.types';
import translate from '../../../global/translations';
import { DatePicker as DateOnlyPicker } from '../pickers/date-picker';
import { DatetimePicker } from '../pickers/datetime-picker';
import { MonthPicker } from '../pickers/month-picker';
import { FocusableControl, Picker } from '../pickers/picker';
import { QuarterPicker } from '../pickers/quarter-picker';
import { TimePicker } from '../pickers/time-picker';
import { WeekPicker } from '../pickers/week-picker';
import { YearPicker } from '../pickers/year-picker';
import { DeferredDestroy } from './deferred-destroy';
import { resolveLanguage } from '../../../util/language';

type CalendarFocus = { control?: FocusableControl };

/**
 * This component is internal and only supposed to be used by
 * the limel-date-picker. This component is needed in order for us
 * to render the flatpickr calendar in a portal.
 *
 * @private
 */
@Component({
    tag: 'limel-flatpickr-adapter',
    shadow: true,
    styleUrl: 'flatpickr-adapter.scss',
})
export class DatePickerCalendar {
    /**
     * The value of the field.
     */
    @Prop()
    public value: Date;

    /**
     * Shown as selected instead of `value` while set.
     */
    @Prop()
    public previewValue?: Date;

    /**
     * Type of date picker.
     */
    @Prop()
    public type: DateType = 'datetime';

    /**
     * Format to display the selected date in.
     */
    @Prop()
    public format: string;

    /**
     * Set to `true` if the calendar should be open.
     */
    @Prop()
    public isOpen: boolean;

    /**
     * The input the user types into. Setting it creates the calendar.
     */
    @Prop()
    public inputElement: HTMLElement;

    /**
     * Defines the localisation for translations and date formatting.
     * Property `format` customizes the localized date format.
     *
     * Defaults to the `defaultLanguage` of `limel-config`, then to the language
     * of the page, then to English.
     */
    @Prop()
    public language?: Languages;

    /**
     * Emitted when the date picker value is changed.
     */
    @Event()
    public change: EventEmitter<Date>;

    private picker: Picker;
    private pickerLanguage: string;
    private calendarFocusToRestore?: CalendarFocus;
    private flatPickrCreated: boolean = false;
    private deferredDestroy = new DeferredDestroy();

    private container: HTMLElement;
    private proxyInput: HTMLInputElement;

    public componentWillLoad() {
        this.pickerLanguage = resolveLanguage(this.language);
        this.picker = this.createPicker(this.pickerLanguage);
    }

    public componentWillUpdate() {
        const language = resolveLanguage(this.language);
        if (language === this.pickerLanguage) {
            return;
        }

        this.calendarFocusToRestore = this.getCalendarFocus();
        this.picker.destroy();
        this.flatPickrCreated = false;
        this.pickerLanguage = language;
        this.picker = this.createPicker(language);
    }

    private getCalendarFocus(): CalendarFocus | undefined {
        const root = this.container?.getRootNode() as ShadowRoot | undefined;
        const focused = root?.activeElement;
        if (!focused || !this.container.contains(focused)) {
            return undefined;
        }

        return { control: this.picker.getFocusedControl(root) };
    }

    private createPicker(language: string): Picker {
        switch (this.type) {
            case 'date': {
                return new DateOnlyPicker(language, this.change, this.format);
            }

            case 'time': {
                return new TimePicker(language, this.change, this.format);
            }

            case 'week': {
                return new WeekPicker(language, this.change, this.format);
            }

            case 'month': {
                return new MonthPicker(
                    language,
                    this.change,
                    translate,
                    this.format
                );
            }

            case 'quarter': {
                return new QuarterPicker(
                    language,
                    this.change,
                    translate,
                    this.format
                );
            }
            case 'year': {
                return new YearPicker(
                    language,
                    this.change,
                    translate,
                    this.format
                );
            }

            default: {
                return new DatetimePicker(language, this.change, this.format);
            }
        }
    }

    // `componentDidUpdate` ignores `value` while the calendar is open.
    @Watch('previewValue')
    protected watchPreviewValue() {
        if (!this.isOpen) {
            return;
        }

        this.picker.setValue(this.previewValue ?? this.value);
    }

    public componentDidUpdate() {
        if (!this.flatPickrCreated) {
            this.createFlatpickr();
            this.restoreCalendarFocus();
        } else if (!this.isOpen) {
            this.picker.setValue(this.value);
        }
    }

    private restoreCalendarFocus() {
        const focus = this.calendarFocusToRestore;
        this.calendarFocusToRestore = undefined;
        if (!focus || !this.flatPickrCreated) {
            return;
        }

        if (focus.control && this.picker.focusControl(focus.control)) {
            return;
        }

        this.picker.focusDay();
    }

    private createFlatpickr() {
        if (!this.inputElement) {
            // The input element is programatically set on this element
            // after its been rendered.
            return;
        }

        if (
            !this.isOpen ||
            (this.container as any).checkVisibility?.() === false
        ) {
            return;
        }

        // Flatpickr focuses the input it is bound to on Escape, Shift+Tab
        // and closing, but the proxy is hidden and can't take focus.
        this.proxyInput.focus = () => this.inputElement.focus();

        this.picker.init(
            this.proxyInput,
            this.container,
            this.previewValue ?? this.value
        );
        this.flatPickrCreated = true;
    }

    /**
     * Moves focus to the selected day, else today, else the first day of
     * the month.
     * @returns `false` when the calendar has no day grid
     */
    @Method()
    public async focusDay(): Promise<boolean> {
        return this.picker?.focusDay() ?? false;
    }

    public connectedCallback() {
        this.deferredDestroy.cancel();
    }

    public disconnectedCallback() {
        this.deferredDestroy.schedule(() => {
            this.picker.destroy();
            this.flatPickrCreated = false;
        });
    }

    public render() {
        return (
            <Host>
                {/* Flatpickr rewrites the text of the input it is bound to,
                    so it gets this hidden one instead of the real field. */}
                <input
                    type="text"
                    tabindex={-1}
                    aria-hidden="true"
                    hidden={true}
                    ref={(el) => (this.proxyInput = el)}
                />
                <div
                    class="container"
                    ref={(el) => (this.container = el)}
                    style={{
                        '--today-label': `"${translate.get(
                            'date-picker.today',
                            resolveLanguage(this.language)
                        )}"`,
                    }}
                />
            </Host>
        );
    }
}
