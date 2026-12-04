import { ChartItem } from '@limetech/lime-elements';
import { Component, h, Host } from '@stencil/core';

const revenue: ChartItem[] = [
    { text: 'Q1', value: 1_250_000 },
    { text: 'Q2', value: 1_840_000 },
    { text: 'Q3', value: 1_520_000 },
    { text: 'Q4', value: 2_310_000 },
];

@Component({
    tag: 'limel-whats-new-example-chart-value-format',
    shadow: true,
    styleUrl: 'whats-new-examples.scss',
})
export class WhatsNewChartValueFormatExample {
    public render() {
        return (
            <Host>
                <limel-chart
                    type="bar"
                    items={revenue}
                    valueFormat="currency"
                    currency="SEK"
                    language="sv"
                    accessibleLabel="Revenue per quarter"
                />
            </Host>
        );
    }
}
