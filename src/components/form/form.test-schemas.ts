import { FormSchema } from './form.types';

export const stringSchema: FormSchema = {
    type: 'object',
    properties: {
        name: { type: 'string', title: 'Name' },
    },
};

export const numberSchema: FormSchema = {
    type: 'object',
    properties: {
        age: { type: 'number', title: 'Age' },
    },
};

export const booleanSchema: FormSchema = {
    type: 'object',
    properties: {
        active: { type: 'boolean', title: 'Active' },
    },
};

export const enumSchema: FormSchema = {
    type: 'object',
    properties: {
        color: {
            type: 'string',
            title: 'Color',
            enum: ['red', 'green', 'blue'],
        },
    },
};

export const optionalOneOfSchema: FormSchema = {
    type: 'object',
    properties: {
        name: { type: 'string', title: 'Name' },
        choice: {
            type: 'string',
            title: 'Choice',
            oneOf: [
                { type: 'string', const: 'a', title: 'A' },
                { type: 'string', const: 'b', title: 'B' },
            ],
        },
        withDefault: {
            type: 'string',
            title: 'With default',
            default: 'preset',
        },
    },
};

export const selectWithOptionMetadataSchema: FormSchema = {
    type: 'object',
    properties: {
        choice: {
            type: 'string',
            title: 'Choice',
            oneOf: [
                {
                    type: 'string',
                    const: 'a',
                    title: 'A',
                    description: 'The first option',
                    lime: { icon: 'check' },
                },
                {
                    type: 'string',
                    const: 'b',
                    title: 'B',
                    readOnly: true,
                    lime: { icon: { name: 'lock', color: 'grey' } },
                },
                { type: 'string', const: 'c', title: 'C' },
            ],
        },
    },
};

export const multiSelectWithOptionMetadataSchema: FormSchema = {
    type: 'object',
    properties: {
        choices: {
            type: 'array',
            title: 'Choices',
            uniqueItems: true,
            items: {
                type: 'string',
                anyOf: [
                    {
                        type: 'string',
                        const: 'a',
                        title: 'A',
                        description: 'The first option',
                        lime: { icon: 'check' },
                    },
                    {
                        type: 'string',
                        const: 'b',
                        title: 'B',
                        readOnly: true,
                        lime: { icon: { name: 'lock', color: 'grey' } },
                    },
                ],
            },
        },
    },
};

export const requiredFieldSchema: FormSchema = {
    type: 'object',
    properties: {
        name: { type: 'string', title: 'Name' },
    },
    required: ['name'],
};

export const twoRequiredFieldsSchema: FormSchema = {
    type: 'object',
    properties: {
        name: { type: 'string', title: 'Name' },
        nickname: { type: 'string', title: 'Nickname' },
    },
    required: ['name', 'nickname'],
};

export const emailFormatSchema: FormSchema = {
    type: 'object',
    properties: {
        email: { type: 'string', title: 'Email', format: 'email' },
    },
    required: ['email'],
};

export const arraySchema: FormSchema = {
    type: 'object',
    properties: {
        tags: {
            type: 'array',
            title: 'Tags',
            items: { type: 'string' },
        },
    },
};

export const nestedObjectSchema: FormSchema = {
    type: 'object',
    properties: {
        address: {
            type: 'object',
            title: 'Address',
            properties: {
                street: { type: 'string', title: 'Street' },
                city: { type: 'string', title: 'City' },
            },
        },
    },
};

export const arrayOfObjectsSchema: FormSchema = {
    type: 'object',
    properties: {
        heroes: {
            type: 'array',
            title: 'Heroes',
            items: {
                type: 'object',
                title: 'Hero',
                properties: {
                    name: { type: 'string', title: 'Name' },
                },
            },
        },
    },
};

export const arrayOfObjectsSchemaWithRequired: FormSchema = {
    type: 'object',
    properties: {
        heroes: {
            type: 'array',
            title: 'Heroes',
            items: {
                type: 'object',
                title: 'Hero',
                properties: {
                    name: { type: 'string', title: 'Name', minLength: 1 },
                },
                required: ['name'],
            },
        },
    },
};

export const dynamicSchema: FormSchema = {
    type: 'object',
    properties: {
        name: { type: 'string', title: 'Name' },
    },
};

export const dynamicSchemaUpdated: FormSchema = {
    type: 'object',
    properties: {
        name: { type: 'string', title: 'Name' },
        email: { type: 'string', title: 'Email' },
    },
};

export const helpSchema: FormSchema = {
    type: 'object',
    properties: {
        name: {
            type: 'string',
            title: 'Name',
            lime: {
                help: {
                    value: 'Enter your full name',
                },
            },
        },
    },
};

export const collapsibleHelpSchema: FormSchema = {
    type: 'object',
    properties: {
        details: {
            type: 'object',
            title: 'Details',
            properties: {
                info: { type: 'string', title: 'Info' },
            },
            lime: {
                collapsible: true,
                help: 'More about the details',
            },
        },
    },
};

export const untitledHelpSchema: FormSchema = {
    type: 'object',
    properties: {
        nickname: {
            type: 'string',
            lime: { help: 'What others call you' },
        },
        details: {
            type: 'object',
            properties: {
                info: { type: 'string', title: 'Info' },
            },
            lime: {
                collapsible: true,
                help: 'More about the details',
            },
        },
    },
};

export const arrayHelpSchema: FormSchema = {
    type: 'object',
    properties: {
        tags: {
            type: 'array',
            title: 'Tags',
            items: { type: 'string' },
            lime: {
                help: {
                    value: 'Words that describe the post',
                },
            },
        },
    },
};

export const arrayOfObjectsHelpSchema: FormSchema = {
    type: 'object',
    properties: {
        heroes: {
            type: 'array',
            title: 'Heroes',
            items: {
                type: 'object',
                title: 'Hero',
                properties: {
                    name: { type: 'string', title: 'Name' },
                },
            },
            lime: {
                help: 'The heroes of the team',
            },
        },
    },
};

export const gridLayoutSchema: FormSchema = {
    type: 'object',
    properties: {
        first: { type: 'string', title: 'First' },
        second: { type: 'string', title: 'Second' },
    },
    lime: {
        layout: {
            type: 'grid',
            columns: 2,
        },
    },
};

export const collapsibleSchema: FormSchema = {
    type: 'object',
    properties: {
        details: {
            type: 'object',
            title: 'Details',
            properties: {
                info: { type: 'string', title: 'Info' },
            },
            lime: {
                collapsible: true,
            },
        },
    },
};

export const collapsibleSchemaWithRequired: FormSchema = {
    type: 'object',
    properties: {
        details: {
            type: 'object',
            title: 'Details',
            properties: {
                info: { type: 'string', title: 'Info' },
            },
            required: ['info'],
            lime: {
                collapsible: true,
            },
        },
    },
};

export const dateSchema: FormSchema = {
    type: 'object',
    properties: {
        birthday: { type: 'string', title: 'Birthday', format: 'date' },
    },
};

// Its component renders a `limel-date-picker` in its shadow root.
export const wrappedDateSchema: FormSchema = {
    type: 'object',
    properties: {
        birthday: {
            type: 'string',
            title: 'Birthday',
            lime: { component: { name: 'test-wrapped-date-picker' } },
        },
    },
};

export const integerSchema: FormSchema = {
    type: 'object',
    properties: {
        count: { type: 'integer', title: 'Count' },
    },
};

export const serverErrorsSchema: FormSchema = {
    type: 'object',
    properties: {
        name: { type: 'string', title: 'Name' },
    },
};

export const transformErrorsSchema: FormSchema = {
    type: 'object',
    properties: {
        code: { type: 'string', title: 'Code', pattern: '^[A-Z]{3}$' },
    },
    required: ['code'],
};

export const customComponentSchema: FormSchema = {
    type: 'object',
    properties: {
        enabled: {
            type: 'boolean',
            title: 'Enabled',
            lime: {
                component: {
                    name: 'limel-switch',
                },
            },
        },
    },
};

export const customComponentWithHeaderSchema: FormSchema = {
    type: 'object',
    title: 'Form',
    properties: {
        enabled: {
            type: 'boolean',
            title: 'Enabled',
            description: 'Turns the feature on',
            lime: {
                help: 'Read more about the feature',
                component: {
                    name: 'limel-switch',
                    showHeader: true,
                },
            },
        },
        section: {
            type: 'object',
            title: 'Section',
            properties: {
                nested: {
                    type: 'boolean',
                    title: 'Nested',
                    lime: {
                        component: {
                            name: 'limel-switch',
                            showHeader: true,
                        },
                    },
                },
            },
        },
    },
};

export const requiredCustomComponentWithHeaderSchema: FormSchema = {
    type: 'object',
    properties: {
        name: { type: 'string', title: 'Name' },
        enabled: {
            type: 'boolean',
            title: 'Enabled',
            description: 'Turns the feature on',
            lime: {
                component: {
                    name: 'limel-switch',
                    showHeader: true,
                },
            },
        },
    },
    required: ['name', 'enabled'],
};

export const customComponentWithHelpSchema: FormSchema = {
    type: 'object',
    properties: {
        enabled: {
            type: 'boolean',
            title: 'Enabled',
            lime: {
                help: 'Read more about the feature',
                component: { name: 'limel-switch' },
            },
        },
    },
};

export const rowLayoutWithCustomComponentHeaderSchema: FormSchema = {
    type: 'object',
    properties: {
        active: {
            type: 'boolean',
            title: 'Active',
            description: 'Active description',
            lime: {
                component: {
                    name: 'limel-switch',
                    showHeader: true,
                },
            },
        },
    },
    lime: {
        layout: {
            type: 'row',
        },
    },
};

export const undefinedComponentSchema: FormSchema = {
    type: 'object',
    properties: {
        field: {
            type: 'string',
            title: 'Field',
            lime: {
                component: {
                    name: 'limel-does-not-exist',
                },
            },
        },
    },
};

export const emptySchema: FormSchema = {
    type: 'object',
    properties: {},
};

export const hiddenFieldSchema: FormSchema = {
    type: 'object',
    properties: {
        visible: { type: 'string', title: 'Visible' },
        secret: {
            type: 'string',
            title: 'Secret',
            lime: { hidden: true },
        },
    },
};

export const readOnlyFieldSchema: FormSchema = {
    type: 'object',
    properties: {
        locked: {
            type: 'string',
            title: 'Locked',
            readOnly: true,
        },
    },
};

export const arrayMaxItemsSchema: FormSchema = {
    type: 'object',
    properties: {
        tags: {
            type: 'array',
            title: 'Tags',
            items: { type: 'string' },
            maxItems: 2,
        },
    },
};

export const arrayItemControlsSchema: FormSchema = {
    type: 'object',
    properties: {
        items: {
            type: 'array',
            title: 'Items',
            items: { type: 'string' },
            lime: {
                allowItemReorder: false,
                allowItemRemoval: false,
            },
        },
    },
};

export const rowLayoutSchema: FormSchema = {
    type: 'object',
    properties: {
        first: {
            type: 'string',
            title: 'First',
            description: 'First field description',
        },
        second: {
            type: 'string',
            title: 'Second',
            description: 'Second field description',
        },
    },
    lime: {
        layout: {
            type: 'row',
        },
    },
};

export const rowLayoutWithCustomComponentSchema: FormSchema = {
    type: 'object',
    properties: {
        name: {
            type: 'string',
            title: 'Name',
            description: 'Name description',
        },
        active: {
            type: 'boolean',
            title: 'Active',
            description: 'Active description',
            lime: {
                component: {
                    name: 'limel-switch',
                },
            },
        },
    },
    lime: {
        layout: {
            type: 'row',
        },
    },
};

export const nestedArrayObjectSchema: FormSchema = {
    type: 'object',
    properties: {
        people: {
            type: 'array',
            title: 'People',
            items: {
                type: 'object',
                title: 'Person',
                properties: {
                    name: { type: 'string', title: 'Name' },
                    address: {
                        type: 'object',
                        title: 'Address',
                        properties: {
                            street: { type: 'string', title: 'Street' },
                            city: { type: 'string', title: 'City' },
                        },
                    },
                },
            },
        },
    },
};

export const arrayItemWithEmptyListSchema: FormSchema = {
    type: 'object',
    properties: {
        people: {
            type: 'array',
            title: 'People',
            items: {
                type: 'object',
                properties: {
                    tags: {
                        type: 'array',
                        title: 'Tags',
                        items: { type: 'string' },
                    },
                    role: { type: 'string', title: 'Role' },
                },
            },
        },
    },
};

export const topLevelStringCustomComponentSchema: FormSchema = {
    type: 'object',
    properties: {
        icon: {
            type: 'string',
            title: 'Icon',
            lime: { component: { name: 'limel-input-field' } },
        },
    },
};

export const stringWithDefaultCustomComponentSchema: FormSchema = {
    type: 'object',
    properties: {
        icon: {
            type: 'string',
            title: 'Icon',
            default: 'decision',
            lime: { component: { name: 'limel-input-field' } },
        },
        name: {
            type: 'string',
            title: 'Name',
        },
    },
};

export const arrayItemWithDependenciesSchema: FormSchema = {
    type: 'object',
    properties: {
        entries: {
            type: 'array',
            title: 'Entries',
            items: {
                type: 'object',
                properties: {
                    useA: {
                        type: 'boolean',
                        title: 'Use A',
                    },
                },
                required: ['useA'],
                dependencies: {
                    useA: {
                        oneOf: [
                            {
                                properties: {
                                    useA: { const: true },
                                    valueA: {
                                        type: 'string',
                                        title: 'Value A',
                                    },
                                },
                            },
                            {
                                properties: {
                                    useA: { const: false },
                                    valueB: {
                                        type: 'string',
                                        title: 'Value B',
                                    },
                                },
                            },
                        ],
                    },
                },
            },
        },
    },
};

export const arrayItemWithDependenciesAndCustomConfigSchema: FormSchema = {
    type: 'object',
    properties: {
        entries: {
            type: 'array',
            title: 'Entries',
            items: {
                type: 'object',
                properties: {
                    useA: {
                        type: 'boolean',
                        title: 'Use A',
                    },
                    config: {
                        type: 'object',
                        title: 'Config',
                        additionalProperties: { type: 'string' },
                        lime: {
                            component: { name: 'limel-input-field' },
                        },
                    },
                },
                required: ['useA'],
                dependencies: {
                    useA: {
                        oneOf: [
                            {
                                properties: {
                                    useA: { const: true },
                                    valueA: {
                                        type: 'string',
                                        title: 'Value A',
                                    },
                                },
                            },
                            {
                                properties: { useA: { const: false } },
                            },
                        ],
                    },
                },
                additionalProperties: true,
            },
        },
    },
};

export const nestedStringCustomComponentSchema: FormSchema = {
    type: 'object',
    properties: {
        views: {
            type: 'array',
            title: 'Views',
            items: {
                type: 'object',
                properties: {
                    icon: {
                        type: 'string',
                        title: 'Icon',
                        lime: { component: { name: 'limel-input-field' } },
                    },
                },
            },
        },
    },
};

export const nestedSchemaPathSchema: FormSchema = {
    type: 'object',
    properties: {
        section: {
            type: 'object',
            title: 'Section',
            properties: {
                details: {
                    type: 'object',
                    title: 'Details',
                    properties: {
                        contact: {
                            type: 'object',
                            title: 'Contact',
                            properties: {
                                name: { type: 'string', title: 'Name' },
                            },
                        },
                    },
                },
            },
        },
    },
};

export const nestedLayoutSchemaPathSchema: FormSchema = {
    type: 'object',
    properties: {
        grid: {
            type: 'object',
            title: 'Grid',
            properties: {
                first: { type: 'string', title: 'First' },
                second: { type: 'string', title: 'Second' },
            },
            lime: { layout: { type: 'grid', columns: 2 } },
        },
        row: {
            type: 'object',
            title: 'Row',
            properties: {
                third: { type: 'string', title: 'Third' },
                fourth: { type: 'string', title: 'Fourth' },
            },
            lime: { layout: { type: 'row' } },
        },
    },
};

export const getConditionalCustomComponentSchema = (
    value: Record<string, any>
): FormSchema => ({
    type: 'object',
    properties: {
        trigger: { type: 'string', title: 'Trigger' },
        ...(value?.trigger === 'show' && {
            color: {
                type: 'string',
                title: 'Color',
                default: 'rgb(0, 0, 0)',
                lime: { component: { name: 'limel-color-picker' } },
            },
        }),
    },
});

export const arrayItemWithEnumAndDefaultSchema: FormSchema = {
    type: 'object',
    properties: {
        entries: {
            type: 'array',
            title: 'Entries',
            items: {
                type: 'object',
                properties: {
                    mode: {
                        type: 'string',
                        title: 'Mode',
                        oneOf: [
                            { const: 'a', title: 'A', type: 'string' },
                            { const: 'b', title: 'B', type: 'string' },
                        ],
                    },
                    plain: {
                        type: 'string',
                        title: 'Plain',
                        default: 'preset',
                    },
                },
            },
        },
    },
};

export const requiredCheckboxSchema: FormSchema = {
    type: 'object',
    properties: {
        accept: { type: 'boolean', title: 'I accept the terms' },
    },
    required: ['accept'],
};

export const nestedTitlesSchema: FormSchema = {
    type: 'object',
    title: 'Form',
    properties: {
        section: {
            type: 'object',
            title: 'Section',
            properties: {
                subsection: {
                    type: 'object',
                    title: 'Subsection',
                    properties: {
                        name: { type: 'string', title: 'Name' },
                    },
                },
            },
        },
        list: {
            type: 'array',
            title: 'List',
            items: { type: 'string' },
        },
    },
};

export const titledRowLayoutSchema: FormSchema = {
    type: 'object',
    title: 'Form',
    properties: {
        first: { type: 'string', title: 'First' },
        second: { type: 'string', title: 'Second' },
    },
    lime: {
        layout: {
            type: 'row',
        },
    },
};

export const untitledRootSchema: FormSchema = {
    type: 'object',
    properties: {
        section: {
            type: 'object',
            title: 'Section',
            properties: {
                name: { type: 'string', title: 'Name' },
            },
        },
    },
};

export const nestedCollapsibleSchema: FormSchema = {
    type: 'object',
    title: 'Form',
    properties: {
        details: {
            type: 'object',
            title: 'Details',
            lime: { collapsible: true },
            properties: {
                address: {
                    type: 'object',
                    title: 'Address',
                    lime: { collapsible: true },
                    properties: {
                        street: { type: 'string', title: 'Street' },
                        position: {
                            type: 'object',
                            title: 'Position',
                            properties: {
                                latitude: { type: 'number', title: 'Latitude' },
                            },
                        },
                    },
                },
            },
        },
    },
};

export const untitledCollapsibleSchema: FormSchema = {
    type: 'object',
    title: 'Form',
    properties: {
        details: {
            type: 'object',
            title: '',
            lime: { collapsible: true },
            properties: {
                section: {
                    type: 'object',
                    title: 'Section',
                    properties: {
                        name: { type: 'string', title: 'Name' },
                    },
                },
            },
        },
    },
};

export const untitledRowSchema: FormSchema = {
    type: 'object',
    title: 'Form',
    properties: {
        first: { type: 'string', title: 'First' },
        second: { type: 'string' },
    },
    lime: {
        layout: {
            type: 'row',
        },
    },
};

export const dependencyWithDefaultsSchema: FormSchema = {
    type: 'object',
    properties: {
        columns: { type: 'integer', title: 'Columns', default: 5 },
        limetype: { type: 'string', title: 'Limetype' },
    },
    dependencies: {
        limetype: {
            properties: {
                propertyName: {
                    type: 'string',
                    title: 'Name property',
                    default: 'name',
                },
            },
        },
    },
};

export const dependencyWithChangingDefaultSchema: FormSchema = {
    type: 'object',
    properties: {
        limetype: { type: 'string', title: 'Limetype' },
    },
    dependencies: {
        limetype: {
            oneOf: [
                {
                    properties: {
                        limetype: { const: 'person' },
                        propertyName: {
                            type: 'string',
                            title: 'Name property',
                            default: 'name',
                        },
                    },
                },
                {
                    properties: {
                        limetype: { const: 'company' },
                        propertyName: {
                            type: 'string',
                            title: 'Name property',
                            default: 'companyName',
                        },
                    },
                },
            ],
        },
    },
};
