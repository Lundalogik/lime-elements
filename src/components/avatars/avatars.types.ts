import { Badge } from '../../global/shared-types/badge.types';
import { Image } from '../../global/shared-types/image.types';
import { InitialsNameType } from '../initials/initials.types';

/**
 * A person, or anything else with a name, that `limel-avatars` shows.
 * @public
 */
export interface Avatar {
    /**
     * The name, which is shown in the tooltip and read by screen readers.
     * When there is no `image`, the initials of the name are shown instead.
     */
    name: string;

    /**
     * What kind of name `name` is, which decides how the initials are worked
     * out. See `InitialsNameType`. Defaults to `default`.
     *
     * With `initials`, the `name` already is the letters to show, so the
     * tooltip shows those letters too.
     */
    nameType?: InitialsNameType;

    /**
     * A picture to show instead of the initials. The initials are shown if
     * the picture fails to load.
     *
     * The `alt` text is not used: the avatar is already named by `name`.
     */
    image?: Image;

    /**
     * Supporting text that is shown below the name in the tooltip, for
     * example a job title.
     */
    helperLabel?: string;

    /**
     * The status of the avatar, shown as a colored dot. Use the
     * `backgroundColor` for the color of the dot, and the `description` to
     * say what it means, for example "Online". The description is shown in
     * the tooltip and read by screen readers. In the list of the `+X` tile,
     * the badge is shown with the description in it.
     *
     * The `label` of the badge is not used.
     */
    badge?: Badge;
}
