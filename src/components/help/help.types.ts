import { OpenDirection } from '../menu/menu.types';
import { Link } from '../../global/shared-types/link.types';

/**
 * This interface represents the properties that can be passed to the
 * `limel-help` component.
 *
 * @public
 */
export interface Help {
    /**
     * What the help is about, for example the title of the field that the
     * help belongs to. A screen reader reads the trigger as "Help about"
     * followed by this text, in the language of the component.
     * The popup that opens is named in the same way.
     *
     * This is not the whole name of the trigger, unlike `accessibleLabel`
     * in other components. Without it, the trigger is named "Help", or by
     * its own text when a custom `trigger` is set.
     */
    accessibleLabel?: string;

    /**
     * Decides the popover's location in relation to the trigger.
     */
    openDirection: OpenDirection;

    /**
     * If supplied, it will render a "Read more" link at the bottom of the content.
     * Even though you can add a link anywhere in the content, it is recommended to
     * use the read more link. Because it will always be displayed at the bottom
     * of the popover after the content, does not scroll away with the content,
     * and it will be styled in a consistent way.
     */
    readMoreLink?: Link;

    /**
     * Visualizes the trigger element. Defaults to: **?**
     * :::important
     * Be consistent across the product if you want to change it to a custom character.
     * All instances of the help component should have the same trigger visualization.
     * :::
     */
    trigger: string;

    /**
     * The markdown content that will be displayed in the popover.
     */
    value: string;
}
