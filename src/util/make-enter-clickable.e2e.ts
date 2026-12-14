import {
    makeEnterClickable,
    removeEnterClickable,
} from './make-enter-clickable';

describe('makeEnterClickable', () => {
    let link: HTMLAnchorElement;
    let handled: number;
    let handlerCancelsDefault: boolean;
    let startUrl: string;

    beforeEach(() => {
        startUrl = location.href;
        link = document.createElement('a');
        link.href = '#record';
        document.body.append(link);
        makeEnterClickable(link);

        handled = 0;
        handlerCancelsDefault = false;
        link.addEventListener('click', (event) => {
            handled++;
            if (handlerCancelsDefault) {
                event.preventDefault();
            }
        });
    });

    afterEach(() => {
        removeEnterClickable(link);
        link.remove();
        history.replaceState(null, '', startUrl);
    });

    const keyDown = (repeat = false) => {
        link.dispatchEvent(
            new KeyboardEvent('keydown', { key: 'Enter', repeat })
        );
    };

    const keyUp = () => {
        link.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter' }));
    };

    const click = (detail = 0) => {
        const event = new MouseEvent('click', {
            bubbles: true,
            cancelable: true,
            detail,
        });
        link.dispatchEvent(event);

        return event;
    };

    it('lets the first click from a held Enter through, with its default action', () => {
        keyDown();
        const first = click();

        expect(handled).toBe(1);
        expect(first.defaultPrevented).toBe(false);
    });

    it('stops the repeated clicks from a held Enter, so a link does not open', () => {
        handlerCancelsDefault = true;

        keyDown();
        click();
        keyDown(true);
        const repeated = click();

        expect(handled).toBe(1);
        expect(repeated.defaultPrevented).toBe(true);
        expect(location.href).toBe(startUrl);
    });

    it('lets a click through again after Enter is released', () => {
        keyDown();
        click();
        keyUp();
        const afterRelease = click();

        expect(handled).toBe(2);
        expect(afterRelease.defaultPrevented).toBe(false);
    });

    it('never stops a pointer click, nor cancels its default action', () => {
        keyDown();
        click();
        const pointerClick = click(1);

        expect(handled).toBe(2);
        expect(pointerClick.defaultPrevented).toBe(false);
    });
});
