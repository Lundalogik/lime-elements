import { GoToPageEvent } from '@limetech/lime-elements';
import { Component, h, Host, State } from '@stencil/core';

@Component({
    tag: 'limel-whats-new-example-pagination',
    shadow: true,
    styleUrl: 'whats-new-examples.scss',
})
export class WhatsNewPaginationExample {
    @State()
    private page = 1;

    public render() {
        return (
            <Host>
                <limel-pagination
                    page={this.page}
                    totalItems={248}
                    onGoToPage={this.handleGoToPage}
                />
            </Host>
        );
    }

    private readonly handleGoToPage = (event: CustomEvent<GoToPageEvent>) => {
        this.page = event.detail.page;
    };
}
