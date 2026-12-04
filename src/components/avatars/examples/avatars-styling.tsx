import { Avatar } from '@limetech/lime-elements';
import { Component, h, Host, State } from '@stencil/core';

/**
 * Styling
 *
 * Use these CSS custom properties to change how the avatars look:
 * - `--avatars-size` sets the size of each avatar. The overlap between the
 *   avatars, and the room they make for the hovered avatar, follow the size,
 *   so the avatars stay inside the component at any size. Use the slider to
 *   try it.
 * - `--avatars-border-radius` sets how round the avatars are.
 * - `--avatars-border-color` sets the color of the ring around each avatar.
 *   Set it to the color of the surface that the avatars are on, so that the
 *   ring looks like a cut-out.
 * - `--avatars-text-color` sets the color of the text in the `+X` tile.
 */
@Component({
    tag: 'limel-example-avatars-styling',
    shadow: true,
    styleUrl: 'avatars-styling.scss',
})
export class AvatarsStylingExample {
    @State()
    private size = 1.75;

    private readonly items: Avatar[] = [
        'Maja Lindqvist',
        'Omar Haddad',
        'Mikko Korhonen',
        'Priya Raman',
        'Mateo Fernández',
        'Hiroshi Tanaka',
        'Amara Okafor',
    ].map((name) => ({ name }));

    public render() {
        return (
            <Host>
                <limel-avatars
                    items={this.items}
                    maxVisible={4}
                    style={{ '--avatars-size': `${this.size}rem` }}
                />
                <limel-example-controls>
                    <limel-slider
                        label="Size"
                        value={this.size}
                        unit="rem"
                        valuemin={1.5}
                        valuemax={5}
                        step={0.25}
                        onChange={this.setSize}
                    />
                </limel-example-controls>
            </Host>
        );
    }

    private readonly setSize = (event: CustomEvent<number>) => {
        event.stopPropagation();
        this.size = event.detail;
    };
}
