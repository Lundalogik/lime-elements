import { FormSchema } from '../form.types';
import { getHelpComponent } from './help';

function schemaWithHelp(help: unknown): FormSchema {
    return { type: 'string', lime: { help } } as FormSchema;
}

test('draws no help when the schema has none', () => {
    expect(getHelpComponent({ type: 'string' })).toBeUndefined();
});

test('uses a help string as the value of the help', () => {
    const element = getHelpComponent(schemaWithHelp('Use the work number'));

    expect(element.props).toEqual({ value: 'Use the work number' });
});

test('adds the extra props to the help', () => {
    const element = getHelpComponent(schemaWithHelp('Use the work number'), {
        slot: 'help',
    });

    expect(element.props).toEqual({
        value: 'Use the work number',
        slot: 'help',
    });
});

test('leaves out the keys that are not a property of the help', () => {
    const element = getHelpComponent(
        schemaWithHelp({
            value: 'Use the work number',
            trigger: 'Tip',
            outerHTML: '<b>Hello</b>',
        })
    );

    expect(element.props).toEqual({
        value: 'Use the work number',
        trigger: 'Tip',
    });
});

test('says that the help is about the title of the schema', () => {
    const element = getHelpComponent({
        ...schemaWithHelp('Use the work number'),
        title: 'Work number',
    });

    expect(element.props).toEqual({
        value: 'Use the work number',
        accessibleLabel: 'Work number',
    });
});

test('says that the help is about the label that the caller gives', () => {
    const element = getHelpComponent(
        { ...schemaWithHelp('Use the work number'), title: 'Work number' },
        undefined,
        'Phone'
    );

    expect(element.props.accessibleLabel).toBe('Phone');
});

test('lets the help in the schema say what it is about', () => {
    const element = getHelpComponent({
        ...schemaWithHelp({
            value: 'Use the work number',
            accessibleLabel: 'Number to call',
        }),
        title: 'Work number',
    });

    expect(element.props.accessibleLabel).toBe('Number to call');
});
