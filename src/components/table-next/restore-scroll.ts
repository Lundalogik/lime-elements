import { TableScrollPosition } from '../table/table.types';

const MAX_ATTEMPTS = 30;

export const isHidden = (element: HTMLElement) => element.clientHeight === 0;

/**
 * Takes the scrolling area of a table to a saved position, once, when its
 * first rows are drawn. A scroll by the user ends it.
 */
export class ScrollRestore {
    private phase: 'before-rows' | 'restoring' | 'done' = 'before-rows';
    private scroller?: HTMLElement;
    private target?: TableScrollPosition;
    private lastPosition: TableScrollPosition = { top: 0, left: 0 };
    private attempts = 0;
    private frame?: number;
    private observer?: ResizeObserver;

    /**
     * @param onStopShort - called when the table cannot be scrolled as far
     * as the saved position
     */
    constructor(private readonly onStopShort: () => void) {}

    public get hasStarted(): boolean {
        return this.phase !== 'before-rows';
    }

    /**
     * Call each time rows have been drawn. Only the first call does anything.
     *
     * @param scroller - the element that scrolls
     * @param target - where to scroll to, if anywhere
     */
    public start(scroller: HTMLElement, target?: TableScrollPosition) {
        if (this.hasStarted) {
            return;
        }

        this.scroller = scroller;
        this.target = target && { top: target.top, left: target.left };
        this.phase = 'restoring';
        scroller.style.overflowAnchor = 'none';
        if (!target || this.hasUserScrolled()) {
            this.stop();

            return;
        }

        this.attempt();
    }

    /**
     * @returns `true` when a scroll has left the user at a position of their
     * own, rather than on the way to the saved one
     */
    public followScroll(): boolean {
        const isOnItsWay =
            this.phase === 'restoring' &&
            (isHidden(this.scroller) || !this.hasUserScrolled());
        if (isOnItsWay) {
            return false;
        }

        this.stop();

        return true;
    }

    public stop() {
        this.phase = 'done';
        this.scroller?.style.removeProperty('overflow-anchor');
        this.pause();
    }

    public pause() {
        cancelAnimationFrame(this.frame);
        this.observer?.disconnect();
    }

    public resume() {
        if (this.phase === 'restoring') {
            this.waitUntilShown();
        }
    }

    private attempt() {
        if (isHidden(this.scroller)) {
            this.waitUntilShown();

            return;
        }

        if (this.hasUserScrolled()) {
            this.stop();

            return;
        }

        const previousPosition = this.lastPosition;
        this.scroller.scrollTop = this.target.top;
        this.scroller.scrollLeft = this.target.left;
        this.lastPosition = this.getPosition();
        if (this.isAt(this.target)) {
            this.stop();

            return;
        }

        this.attempts += 1;
        if (this.attempts < MAX_ATTEMPTS) {
            this.frame = requestAnimationFrame(() => this.attempt());

            return;
        }

        this.stop();
        const willSendScrollEvent = !this.isAt(previousPosition);
        if (!willSendScrollEvent) {
            this.onStopShort();
        }
    }

    private waitUntilShown() {
        this.observer = new ResizeObserver(() => {
            if (isHidden(this.scroller)) {
                return;
            }

            this.observer.disconnect();
            this.lastPosition = this.getPosition();
            this.attempts = 0;
            this.attempt();
        });
        this.observer.observe(this.scroller);
    }

    private getPosition(): TableScrollPosition {
        return {
            top: this.scroller.scrollTop,
            left: this.scroller.scrollLeft,
        };
    }

    private hasUserScrolled(): boolean {
        return !this.isAt(this.lastPosition);
    }

    private isAt({ top, left }: TableScrollPosition): boolean {
        return (
            Math.abs(this.scroller.scrollTop - top) < 1 &&
            Math.abs(this.scroller.scrollLeft - left) < 1
        );
    }
}
