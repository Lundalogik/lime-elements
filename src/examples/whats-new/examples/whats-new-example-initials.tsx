import { Component, h, Host } from '@stencil/core';

const PICTURE =
    'https://lundalogik.github.io/lime-elements/780af2a6-d3d1-4593-8642-f03210d09271.png';

const NAMES = ['Omar Haddad', 'Elin Berg', 'Jonas Ek'];

@Component({
    tag: 'limel-whats-new-example-initials',
    shadow: true,
    styleUrl: 'whats-new-examples.scss',
})
export class WhatsNewInitialsExample {
    public render() {
        return (
            <Host>
                <img src={PICTURE} alt="Maja Lindqvist" />
                {NAMES.map((name) => (
                    <limel-initials key={name} name={name} />
                ))}
            </Host>
        );
    }
}
