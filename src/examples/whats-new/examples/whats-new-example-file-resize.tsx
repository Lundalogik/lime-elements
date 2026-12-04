import { FileInfo, ResizeOptions } from '@limetech/lime-elements';
import { Component, h, Host, State } from '@stencil/core';

const options: ResizeOptions = {
    width: 800,
    height: 600,
    fit: 'contain',
    type: 'image/jpeg',
    quality: 0.85,
};

@Component({
    tag: 'limel-whats-new-example-file-resize',
    shadow: true,
    styleUrl: 'whats-new-examples.scss',
})
export class WhatsNewFileResizeExample {
    @State()
    private file?: FileInfo;

    public render() {
        return (
            <Host>
                <limel-file
                    label="Upload a photo"
                    accept="image/jpeg,image/png"
                    resizeImage={options}
                    value={this.file}
                    onChange={this.handleChange}
                />
            </Host>
        );
    }

    private readonly handleChange = (event: CustomEvent<FileInfo>) => {
        this.file = event.detail;
    };
}
