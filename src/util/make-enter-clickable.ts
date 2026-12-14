const eventHandlers: WeakMap<HTMLElement, EnterClickable> = new WeakMap();

class EnterClickable {
    private isActive = false;
    private hasJustReleasedEnter = true;

    constructor(private element: HTMLElement) {}

    // The element can lose focus without a `blur`, for example when it is
    // disabled while Enter is down. The `keyup` is then missed, so a new
    // press starts over, also when the last one was never released.
    private handleKeyDown = (event: KeyboardEvent) => {
        if (event.key !== 'Enter' || event.repeat) {
            return;
        }

        this.isActive = true;
        this.hasJustReleasedEnter = true;
    };

    private handleKeyUp = (event: KeyboardEvent) => {
        if (!(event.key === 'Enter' && this.isActive)) {
            return;
        }

        this.isActive = false;
        this.hasJustReleasedEnter = true;
    };

    private handleBlur = () => {
        this.isActive = false;
        this.hasJustReleasedEnter = true;
    };

    // A click from the keyboard has a `detail` of 0. A click from a pointer
    // is never a repeat of Enter, so it always passes.
    private handleClick = (event: MouseEvent) => {
        if (!this.isActive || event.detail > 0) {
            return;
        }

        if (this.hasJustReleasedEnter) {
            this.hasJustReleasedEnter = false;

            return;
        }

        event.preventDefault();
        event.stopImmediatePropagation();
    };

    private callbacks: CallBacks = {
        keydownHandler: this.handleKeyDown.bind(this),
        keyupHandler: this.handleKeyUp.bind(this),
        blurHandler: this.handleBlur.bind(this),
        clickHandler: this.handleClick.bind(this),
    };

    public enable() {
        this.element.addEventListener('keydown', this.callbacks.keydownHandler);
        this.element.addEventListener('keyup', this.callbacks.keyupHandler);
        this.element.addEventListener('blur', this.callbacks.blurHandler);
        this.element.addEventListener('click', this.callbacks.clickHandler, {
            capture: true,
        });
    }

    public disable() {
        this.element.removeEventListener(
            'keydown',
            this.callbacks.keydownHandler
        );
        this.element.removeEventListener('keyup', this.callbacks.keyupHandler);
        this.element.removeEventListener('blur', this.callbacks.blurHandler);
        this.element.removeEventListener('click', this.callbacks.clickHandler, {
            capture: true,
        });
    }
}

/**
 * Overrides the default browser behavior for clickable elements.
 * When focused and pressing down Enter, avoids calling onClick repeatedly.
 * The repeated clicks are also cancelled, so a link does not open its
 * address on them.
 *
 * **Accessibility Context:**
 * Per WCAG 2.1 guidelines, keyboard users must be able to activate buttons and
 * clickable elements using both Enter and Space keys. Browsers natively support
 * both keys on button elements, allowing keyboard-only users full access to
 * interactive controls.
 *
 * **Why only Enter, not Space?**
 * - Enter key: Fires click events repeatedly while held down (browser bug/quirk)
 * - Space key: Fires click only once on keyup (correct behavior)
 *
 * This utility only fixes the problematic Enter key behavior. Space key
 * works correctly by default and doesn't need intervention.
 *
 * @param element - The clickable element
 */
export function makeEnterClickable(element: HTMLElement) {
    if (eventHandlers.has(element)) {
        return;
    }

    const enterClickable = new EnterClickable(element);
    enterClickable.enable();
    eventHandlers.set(element, enterClickable);
}

/**
 * Removes the keyboard-enter click override behavior from an element.
 * Call this during teardown (e.g. `disconnectedCallback`) to avoid leaking
 * event listeners.
 *
 * @param element - The clickable element
 */
export function removeEnterClickable(element: HTMLElement) {
    const enterClickable: EnterClickable = eventHandlers.get(element);
    if (!enterClickable) {
        return;
    }

    enterClickable.disable();
    eventHandlers.delete(element);
}

interface CallBacks {
    keydownHandler: (arg: KeyboardEvent) => void;
    keyupHandler: (arg: KeyboardEvent) => void;
    blurHandler: () => void;
    clickHandler: (arg: MouseEvent) => void;
}
