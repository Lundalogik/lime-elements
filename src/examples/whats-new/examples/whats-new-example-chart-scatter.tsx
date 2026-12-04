import { ChartItem } from '@limetech/lime-elements';
import { Component, h, Host } from '@stencil/core';

const items: ChartItem[] = [
    { text: 'Week 1', value: [8, 12] },
    { text: 'Week 2', value: [12, 9] },
    { text: 'Week 3', value: [12, 11] },
    { text: 'Week 4', value: [18, 22] },
    { text: 'Week 5', value: [20, 21] },
    { text: 'Week 6', value: [27, 35] },
    { text: 'Week 7', value: [30, 33] },
    { text: 'Week 8', value: [36, 41] },
    { text: 'Week 9', value: [42, 38] },
    { text: 'Week 10', value: [48, 52] },
];

@Component({
    tag: 'limel-whats-new-example-chart-scatter',
    shadow: true,
    styleUrl: 'whats-new-examples.scss',
})
export class WhatsNewChartScatterExample {
    public render() {
        return (
            <Host>
                <limel-chart
                    type="scatter"
                    items={items}
                    accessibleLabel="New customers per marketing spend"
                    accessibleItemsLabel="Marketing spend (in thousands)"
                    accessibleValuesLabel="New customers"
                />
            </Host>
        );
    }
}
