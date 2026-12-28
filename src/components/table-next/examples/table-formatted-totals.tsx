import { Component, h, Host, State } from '@stencil/core';
import {
    Column,
    ColumnAggregatorType,
    LimelSelectCustomEvent,
    Option,
} from '@limetech/lime-elements';
import { Invoice, invoices } from '../../table/examples/invoices';

/**
 * Formatted Totals
 *
 * A column can show a total below its rows. Set its `aggregator` to one of the
 * built-in ones, and the table works out the total for you.
 *
 * If the column also has a `formatter`, a sum, average, minimum or maximum is
 * shown with it, so that the total looks like the values above it. A count is
 * not formatted, because it is a number of rows: three invoices are not "3 kr".
 *
 * :::note
 * A formatter normally gets the value and the row. A total does not belong to
 * any row, so for a total the formatter gets the value alone. If your
 * formatter reads the row, make sure that it also works without one.
 * :::
 *
 * In this example, you can try the different totals for the "Amount" column.
 */
@Component({
    tag: 'limel-example-table-formatted-totals',
    styleUrl: 'table-formatted-totals.scss',
    shadow: true,
})
export class TableFormattedTotalsExample {
    @State()
    private total: Option<ColumnAggregatorType>;

    private readonly totals: Array<Option<ColumnAggregatorType>> = [
        { text: 'Sum', value: ColumnAggregatorType.Sum },
        { text: 'Average', value: ColumnAggregatorType.Average },
        { text: 'Minimum', value: ColumnAggregatorType.Minimum },
        { text: 'Maximum', value: ColumnAggregatorType.Maximum },
        { text: 'Count', value: ColumnAggregatorType.Count },
    ];

    @State()
    private columns: Array<Column<Invoice>> = [];

    public componentWillLoad() {
        this.selectTotal(this.totals[0]);
    }

    public render() {
        return (
            <Host>
                <limel-table-next data={invoices} columns={this.columns} />
                <limel-example-controls>
                    <limel-select
                        label="Total"
                        options={this.totals}
                        value={this.total}
                        onChange={this.handleChange}
                    />
                </limel-example-controls>
            </Host>
        );
    }

    private readonly handleChange = (
        event: LimelSelectCustomEvent<Option<ColumnAggregatorType>>
    ) => {
        this.selectTotal(event.detail);
    };

    private selectTotal(total: Option<ColumnAggregatorType>) {
        this.total = total;
        this.columns = [
            { title: 'Invoice no.', field: 'invoiceNumber' },
            { title: 'Invoice Date', field: 'invoiceDate' },
            { title: 'Reference person', field: 'referencePerson' },
            {
                title: 'Amount',
                field: 'amount',
                horizontalAlign: 'right',
                formatter: this.formatAmount,
                aggregator: total.value,
            },
        ];
    }

    private readonly formatAmount = (amount: number) =>
        `${amount.toFixed(2)} kr`;
}
