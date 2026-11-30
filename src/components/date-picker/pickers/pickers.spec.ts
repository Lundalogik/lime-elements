import translate from '../../../global/translations';
import { MonthPicker } from './month-picker';
import { QuarterPicker } from './quarter-picker';
import { YearPicker } from './year-picker';

describe('a picker that has been destroyed', () => {
    const emitter = { emit: vi.fn() } as any;

    it.each([
        ['month', () => new MonthPicker('en', emitter, translate)],
        ['quarter', () => new QuarterPicker('en', emitter, translate)],
        ['year', () => new YearPicker('en', emitter, translate)],
    ])(
        'does not redraw the selection of a %s picker, as a pending close would ask it to',
        (_, create) => {
            const picker = create();
            (picker as any).flatpickr = { destroy: vi.fn() };
            picker.destroy();

            expect(() => (picker as any).redrawSelection()).not.toThrow();
        }
    );
});
