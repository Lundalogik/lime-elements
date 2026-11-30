import flatpickr from 'flatpickr';
import FlatpickrLanguages from 'flatpickr/dist/l10n';
import { EventEmitter } from '@stencil/core';
import 'moment/locale/da';
import 'moment/locale/de';
import 'moment/locale/fi';
import 'moment/locale/fr';
import 'moment/locale/nb';
import 'moment/locale/nl';
import 'moment/locale/sv';
import moment from 'moment/moment';
import { isAndroidDevice, isIOSDevice } from '../../../util/device';
import { getPrimarySubtag, getSupportedLocale } from '../../../util/language';

const ARIA_DATE_FORMAT = 'F j, Y';

export type FocusableControl =
    'month' | 'year' | 'hour' | 'minute' | 'second' | 'amPM';

const FOCUSABLE_CONTROLS: FocusableControl[] = [
    'month',
    'year',
    'hour',
    'minute',
    'second',
    'amPM',
];

export abstract class Picker {
    private formatter = (date: Date) =>
        moment(date).locale(this.getMomentLang()).format(this.dateFormat);

    protected dateFormat: string;
    protected language: string = 'en';

    protected flatpickr: flatpickr.Instance;
    protected nativePicker: boolean;

    public constructor(
        language: string,
        protected change: EventEmitter<Date>,
        dateFormat: string
    ) {
        this.language = language;
        const isMobile = isIOSDevice() || isAndroidDevice();
        this.nativePicker = isMobile;
        if (dateFormat) {
            this.dateFormat = dateFormat;
        }

        this.getWeek = this.getWeek.bind(this);
        this.handleClose = this.handleClose.bind(this);
        this.handleOnClose = this.handleOnClose.bind(this);
        this.getFlatpickrLang = this.getFlatpickrLang.bind(this);
    }

    public init(element: HTMLElement, container: HTMLElement, value?: Date) {
        const config: flatpickr.Options.Options = {
            clickOpens: this.nativePicker,
            disableMobile: !this.nativePicker,
            formatDate: this.nativePicker ? undefined : this.formatDate,
            appendTo: container,
            onClose: this.handleOnClose,
            defaultDate: value,
            onValueUpdate: this.handleClose,
            inline: !this.nativePicker,
            locale:
                FlatpickrLanguages[this.getFlatpickrLang()] ||
                FlatpickrLanguages.en,
            getWeek: this.getWeek,
            ...this.getConfig(this.nativePicker),
        };

        // Week numbers designate weeks as starting with Monday and
        // ending with Sunday. To make the week numbers make sense,
        // the calendar has to show weeks in the same way.
        (config.locale as flatpickr.CustomLocale).firstDayOfWeek = 1;

        this.flatpickr = flatpickr(element, config) as flatpickr.Instance;
    }

    public setValue(value: Date) {
        const currentlySelected = this.flatpickr?.selectedDates[0];
        const isUnchanged = currentlySelected
            ? value?.getTime() === currentlySelected.getTime()
            : !value;

        if (!this.flatpickr || isUnchanged) {
            // Runs on every re-render, so skip an unchanged date.
            return;
        }

        this.flatpickr.setDate(value, false);
        this.redrawSelection();
    }

    /**
     * A silent `setDate` fires no Flatpickr hooks, so a picker that marks
     * its selection from hooks does it here instead.
     */
    protected redrawSelection(): void {
        // The default day grid is redrawn by Flatpickr itself.
    }

    public getFocusedControl(
        root: DocumentOrShadowRoot
    ): FocusableControl | undefined {
        const focused = root.activeElement;
        if (!focused) {
            return undefined;
        }

        return FOCUSABLE_CONTROLS.find(
            (control) => this.getControl(control) === focused
        );
    }

    public focusControl(control: FocusableControl): boolean {
        const element = this.getControl(control);
        element?.focus();

        return !!element;
    }

    private getControl(control: FocusableControl): HTMLElement | undefined {
        const instance = this.flatpickr;
        if (!instance) {
            return undefined;
        }

        return {
            month: instance.monthsDropdownContainer,
            year: instance.currentYearElement,
            hour: instance.hourElement,
            minute: instance.minuteElement,
            second: instance.secondElement,
            amPM: instance.amPM,
        }[control];
    }

    // Flatpickr only does this on key presses in the input it is bound to.
    public focusDay(): boolean {
        const day = this.getDayToFocus();
        day?.focus();

        return !!day;
    }

    // The same order Flatpickr uses.
    private getDayToFocus(): HTMLElement | undefined {
        const days = this.flatpickr?.daysContainer;
        if (!days) {
            return;
        }

        const isVisible = (day?: HTMLElement) =>
            day?.isConnected && days.contains(day);

        return [
            this.flatpickr.selectedDateElem,
            this.flatpickr.todayDateElem,
            days.querySelector<HTMLElement>(
                '.flatpickr-day:not(.prevMonthDay):not(.nextMonthDay)'
            ),
        ].find(isVisible);
    }

    public redraw() {
        this.flatpickr?.redraw();
    }

    public destroy() {
        if (!this.flatpickr) {
            return;
        }

        this.flatpickr.destroy();
        this.flatpickr = null;
    }

    public abstract getConfig(
        useNativePicker: boolean
    ): flatpickr.Options.Options;

    protected handleClose(selectedDates): Promise<any> {
        return new Promise((resolve) => {
            setTimeout(() => {
                const pickerDate = this.getPickerDate(selectedDates);
                this.change.emit(pickerDate);
                resolve(pickerDate);
            }, 0);
        });
    }

    protected getFlatpickrLang() {
        const language = getPrimarySubtag(this.language);
        if (language === 'nb') {
            return 'no';
        }
        return language;
    }

    protected getMomentLang() {
        const language = getPrimarySubtag(this.language);
        if (language === 'no') {
            return 'nb';
        }

        return language;
    }

    private getPickerDate(selectedDates) {
        return selectedDates[0] ? new Date(selectedDates[0].toJSON()) : null;
    }

    private get formatDate() {
        const longDateFormat = new Intl.DateTimeFormat(
            getSupportedLocale(this.language) ?? 'en',
            { dateStyle: 'long' }
        );

        return (date: Date | null, format: string): string => {
            if (!date) {
                return '';
            }

            if (format === ARIA_DATE_FORMAT) {
                return longDateFormat.format(date);
            }

            return this.formatter(date);
        };
    }

    private getWeek(date) {
        return moment(date).isoWeek();
    }

    private handleOnClose() {
        this.flatpickr?.element.focus();
    }
}
