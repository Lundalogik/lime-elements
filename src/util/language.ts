import { globalConfig } from '../global/config';
import { Languages } from '../components/date-picker/date.types';

/**
 * Reduce a language to the primary subtag that our language maps are keyed by.
 *
 * A `language` prop is typed, but a custom element takes whatever string an
 * attribute carries — commonly a full BCP 47 tag such as `nb-NO`, since a host
 * application often derives the language from `document.documentElement.lang`.
 * Anything that is not a string must resolve rather than throw, so that an
 * unexpected value can never break a component's render.
 *
 * Examples:
 *  - "nb" => "nb"
 *  - "nb-NO" => "nb"
 *  - "SV-SE" => "sv"
 *  - undefined => ""
 *
 * @param language - the language to reduce
 * @returns the lower-cased primary subtag, or an empty string
 */
export function getPrimarySubtag(language: unknown): string {
    if (typeof language !== 'string') {
        return '';
    }

    return language.toLowerCase().split('-', 1)[0];
}

/**
 * The locale that `Intl` writes numbers and dates in for `language`, or
 * `undefined` when it cannot write in that language. `Intl` throws on a
 * tag it cannot read, such as `sv_SE`, and quietly uses the viewer's own
 * locale for one it does not know, such as `zz`. A component that writes in
 * its `language` while it renders checks it here, and falls back to English
 * when this gives `undefined`.
 *
 * Examples:
 *  - "sv" => "sv"
 *  - "SV-se" => "sv-SE"
 *  - "sv_SE" => undefined
 *  - "zz" => undefined
 *  - undefined => undefined
 *
 * @param language - the language to write in
 * @returns the locale, or `undefined`
 */
export function getSupportedLocale(language: unknown): string | undefined {
    if (typeof language !== 'string') {
        return;
    }

    try {
        return Intl.NumberFormat.supportedLocalesOf(language)[0];
    } catch {
        return;
    }
}

const supportedLanguages: Record<Languages, true> = {
    da: true,
    de: true,
    en: true,
    fi: true,
    fr: true,
    nb: true,
    nl: true,
    no: true,
    sv: true,
};

/**
 * The languages that Lime Elements has translations for, and that the
 * formatting of dates is written for. Typed as a record of `Languages`, so
 * that a language added to the type but left out here does not compile.
 */
export const SUPPORTED_LANGUAGES = Object.keys(
    supportedLanguages
) as Languages[];

function isUsableDefault(language: unknown): language is string {
    return (
        (SUPPORTED_LANGUAGES as readonly string[]).includes(
            getPrimarySubtag(language)
        ) && getSupportedLocale(language) !== undefined
    );
}

/**
 * The language a component writes in when it has none of its own: the
 * `defaultLanguage` of `limel-config`, then the `lang` of the page, then
 * English. A default that is not one of `SUPPORTED_LANGUAGES`, such as a page
 * in Spanish, or that `Intl` cannot read, such as "sv-", is skipped, because
 * nothing here is written in it. Read it when rendering, because the default
 * may be set after the component was created: a component that reads it while
 * it renders is rendered again when `limel-config` changes the default, and one
 * that reads it anywhere else is not.
 *
 * Examples:
 *  - ("de", with a page in Swedish) => "de"
 *  - (nothing, with a page in "sv-SE") => "sv-SE"
 *  - (nothing, with a page in "es") => "en"
 *  - (nothing, with a page in "en_US") => "en"
 *  - (nothing, with a page in "sv-") => "en"
 *
 * @param language - the language of the component, if it has one
 * @returns `language` when it is set, otherwise the first default that is supported
 */
export function resolveLanguage(language?: string): string {
    return (
        language ||
        [globalConfig.defaultLanguage, document.documentElement.lang].find(
            isUsableDefault
        ) ||
        'en'
    );
}

/**
 * Wraps `build` so that what it makes is kept until it is asked for in
 * another language, for the formatters that a component needs on every render
 * but that are expensive to make.
 *
 * @param build - makes the value for a language
 * @returns a function that gives the value for a language, making it only
 * when the language is not the one it was last asked for
 */
export function rememberPerLanguage<T>(
    build: (language: string) => T
): (language: string) => T {
    let remembered: { language: string; value: T } | undefined;

    return (language) => {
        if (remembered?.language !== language) {
            remembered = { language, value: build(language) };
        }

        return remembered.value;
    };
}
