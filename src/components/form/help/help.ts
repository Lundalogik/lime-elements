import React from 'react';
import { FormSchema } from '../form.types';
import { getHelpProps } from '../../form-header/help-props';

/**
 *
 * @param schema
 * @param extraProps - additional props to pass to the limel-help element
 * @param label - what the help is about; the title of the schema unless the
 * caller knows a better one. A label in the schema's help wins over it.
 */
export function getHelpComponent(
    schema: FormSchema,
    extraProps?: Record<string, unknown>,
    label: string | undefined = schema.title
) {
    const help = schema.lime?.help;

    if (!help) {
        return;
    }

    return React.createElement('limel-help', {
        accessibleLabel: label,
        ...getHelpProps(help),
        ...extraProps,
    });
}
