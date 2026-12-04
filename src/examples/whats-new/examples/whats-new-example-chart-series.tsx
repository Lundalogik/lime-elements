import { ChartSeries } from '@limetech/lime-elements';
import { Component, h, Host } from '@stencil/core';

const series: ChartSeries[] = [
    {
        text: 'Won',
        items: [
            { text: 'Jan', value: 12 },
            { text: 'Feb', value: 15 },
            { text: 'Mar', value: 9 },
            { text: 'Apr', value: 18 },
        ],
    },
    {
        text: 'Lost',
        items: [
            { text: 'Jan', value: 7 },
            { text: 'Feb', value: 9 },
            { text: 'Mar', value: 11 },
            { text: 'Apr', value: 6 },
        ],
    },
];

@Component({
    tag: 'limel-whats-new-example-chart-series',
    shadow: true,
    styleUrl: 'whats-new-examples.scss',
})
export class WhatsNewChartSeriesExample {
    public render() {
        return (
            <Host>
                <limel-chart
                    type="bar"
                    series={series}
                    accessibleLabel="Deals per month"
                    accessibleItemsLabel="Month"
                />
            </Host>
        );
    }
}
