import {
    Component,
    Element,
    Event,
    EventEmitter,
    h,
    Host,
    Prop,
    State,
} from '@stencil/core';
import translate from '../../global/translations';
import { dragToResize } from '../../util/drag-to-resize';
import {
    getKeyboardSizeChange,
    getOrientation,
    measureSize,
} from '../../util/resize-location';
import { Languages } from '../date-picker/date.types';

const SEPARATOR_ID = 'separator';

/**
 * A handle on an edge of an element. The user drags it, or presses the arrow
 * keys while it has focus, to resize the element.
 *
 * The handle does not resize the element. It emits `changeSize` with the size
 * that the user asks for, and your code limits it and applies it. Give the new
 * size back to the handle as `value`.
 *
 * Place the handle as a direct child of the element that it resizes, and give
 * the element a `position` other than `static`.
 *
 * ## Accessibility
 * The handle can be reached with the <kbd>Tab</kbd> key. It is named after
 * `resizableRegionLabel`, and a tooltip tells how to resize it. The name and
 * the tooltip are translated.
 *
 * @exampleComponent limel-example-resize-handle-basic
 * @exampleComponent limel-example-resize-handle-locations
 * @exampleComponent limel-example-resize-handle-grab-area
 * @exampleComponent limel-example-resize-handle-accessibility
 * @private
 */
@Component({
    tag: 'limel-resize-handle',
    shadow: { delegatesFocus: true },
    styleUrl: 'resize-handle.scss',
})
export class ResizeHandle {
    /**
     * The edge of the element where the handle sits. A handle on the `left`
     * or the `right` edge resizes the width, and a handle on the `top` or the
     * `bottom` edge resizes the height.
     */
    @Prop({ reflect: true })
    public location: 'left' | 'right' | 'top' | 'bottom' = 'left';

    /**
     * The name of the region that the handle resizes, for example
     * `side panel`. The accessible name of the handle is "Resize" followed by
     * this name, for example "Resize side panel". When no name is set, the
     * handle is named "Resize this region".
     *
     * Write the name in the language that is set in `language`, in the form
     * that reads right after "Resize", for example `side panel` in English
     * and `sidopanelen` in Swedish.
     */
    @Prop({ reflect: true })
    public resizableRegionLabel?: string;

    /**
     * Defines the language for translations.
     *
     * Defaults to the `defaultLanguage` of `limel-config`, then to the language
     * of the page, then to English.
     */
    @Prop({ reflect: true })
    public language?: Languages;

    /**
     * The current size of the element, in pixels: the width when `location` is
     * `left` or `right`, and the height when it is `top` or `bottom`.
     *
     * Screen readers announce it as the current value of the handle. Keep it
     * in step with the size of the element.
     */
    @Prop()
    public value?: number;

    /**
     * The smallest size that the element can have, in pixels. Screen readers
     * announce it. The handle does not enforce it, so limit the size that
     * `changeSize` emits in your own code.
     */
    @Prop()
    public min?: number;

    /**
     * The largest size that the element can have, in pixels. Screen readers
     * announce it. The handle does not enforce it, so limit the size that
     * `changeSize` emits in your own code.
     */
    @Prop()
    public max?: number;

    /**
     * Emitted on each pointer move during a drag, and on each arrow key press.
     * The detail is the size that the user asks for, in pixels. It includes
     * padding and borders, so the element must use `box-sizing: border-box`.
     * Limit it, apply it to the element, and set the result as `value`.
     */
    @Event({ bubbles: false, composed: false })
    public changeSize: EventEmitter<number>;

    /**
     * Emitted after the last `changeSize` when the user has finished a resize:
     * when the pointer is released after it has moved, and after each arrow key
     * press. Pressing and releasing the handle without moving it emits nothing.
     */
    @Event({ bubbles: false, composed: false })
    public endResize: EventEmitter<void>;

    @State()
    private isPointerOver = false;

    @State()
    private hasKeyboardFocus = false;

    @Element()
    private host: HTMLElement;

    private stopResizing?: () => void;

    public connectedCallback() {
        this.stopResizing = dragToResize(this.host, {
            getLocation: () => this.location,
            getSize: this.elementSize,
            resize: (size) => this.changeSize.emit(size),
            end: () => this.endResize.emit(),
        });
    }

    public disconnectedCallback() {
        this.stopResizing?.();
        this.stopResizing = undefined;
    }

    public render() {
        const name = this.getName();

        return (
            <Host
                onKeyDown={this.handleKeyDown}
                onPointerEnter={this.handlePointerEnter}
                onPointerLeave={this.handlePointerLeave}
            >
                <div
                    role="separator"
                    id={SEPARATOR_ID}
                    tabindex="0"
                    aria-orientation={getOrientation(this.location)}
                    aria-label={name}
                    aria-valuenow={this.value}
                    aria-valuemin={this.min}
                    aria-valuemax={this.max}
                    onFocus={this.handleFocus}
                    onBlur={this.handleBlur}
                >
                    <div role="presentation">
                        <span />
                        <span />
                        <span />
                    </div>
                </div>
                <limel-tooltip
                    elementId={SEPARATOR_ID}
                    label={name}
                    helperLabel={this.getHint()}
                    openDirection={this.location}
                />
            </Host>
        );
    }

    private getName(): string {
        if (!this.resizableRegionLabel) {
            return translate.get(
                'resize-handle.resize-this-region',
                this.language
            );
        }

        return translate.get('resize-handle.resize', this.language, {
            region: this.resizableRegionLabel,
        });
    }

    private getHint(): string {
        if (this.isPointerOver && !this.hasKeyboardFocus) {
            return translate.get('resize-handle.drag', this.language);
        }

        const key =
            getOrientation(this.location) === 'vertical'
                ? 'resize-handle.keys-left-right'
                : 'resize-handle.keys-up-down';

        return translate.get(key, this.language);
    }

    private handlePointerEnter = () => {
        this.isPointerOver = true;
    };

    private handlePointerLeave = () => {
        this.isPointerOver = false;
    };

    private handleFocus = (event: FocusEvent) => {
        this.hasKeyboardFocus = (event.currentTarget as HTMLElement).matches(
            ':focus-visible'
        );
    };

    private handleBlur = () => {
        this.hasKeyboardFocus = false;
    };

    private handleKeyDown = (event: KeyboardEvent) => {
        const change = getKeyboardSizeChange(this.location, event.key);
        if (change === undefined) {
            return;
        }

        event.preventDefault();
        this.hasKeyboardFocus = true;
        this.changeSize.emit(this.elementSize() + change);
        this.endResize.emit();
    };

    private elementSize = (): number => {
        return measureSize(this.resizableElement(), this.location);
    };

    private resizableElement(): HTMLElement {
        if (this.host.parentElement) {
            return this.host.parentElement;
        }

        return (this.host.getRootNode() as ShadowRoot).host as HTMLElement;
    }
}
