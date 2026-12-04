import { FileInfo } from '@limetech/lime-elements';
import { Component, h, Host } from '@stencil/core';

const file: FileInfo = {
    id: 1,
    filename: 'annual-report.pdf',
    progress: 40,
};

@Component({
    tag: 'limel-whats-new-example-file-progress',
    shadow: true,
    styleUrl: 'whats-new-examples.scss',
})
export class WhatsNewFileProgressExample {
    public render() {
        return (
            <Host>
                <limel-file label="Attach a file" value={file} />
            </Host>
        );
    }
}
