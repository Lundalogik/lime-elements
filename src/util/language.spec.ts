import { globalConfig } from '../global/config';
import {
    SUPPORTED_LANGUAGES,
    getSupportedLocale,
    rememberPerLanguage,
    resolveLanguage,
} from './language';

test.each([
    ['sv', 'sv'],
    ['SV-se', 'sv-SE'],
    ['nb-NO', 'nb-NO'],
])('the locale of %s is %s', (language, locale) => {
    expect(getSupportedLocale(language)).toBe(locale);
});

test.each([
    ['a tag Intl cannot read', 'sv_SE'],
    ['a language Intl does not know', 'zz'],
    ['an empty language', ''],
    ['a language that is not text', undefined],
])('%s has no locale', (_, language) => {
    expect(getSupportedLocale(language)).toBeUndefined();
});

describe('resolveLanguage', () => {
    afterEach(() => {
        globalConfig.defaultLanguage = undefined;
        document.documentElement.lang = '';
    });

    it('prefers the language of the component', () => {
        globalConfig.defaultLanguage = 'sv';
        document.documentElement.lang = 'fi';

        expect(resolveLanguage('de')).toBe('de');
    });

    it('uses the default language of limel-config when the component has none', () => {
        globalConfig.defaultLanguage = 'sv';
        document.documentElement.lang = 'fi';

        expect(resolveLanguage()).toBe('sv');
    });

    it('uses the language of the page when no default language is set', () => {
        document.documentElement.lang = 'fi';

        expect(resolveLanguage()).toBe('fi');
    });

    it('falls back to English when nothing is set', () => {
        expect(resolveLanguage()).toBe('en');
    });

    it('uses a default with a region, which the language of a page often has', () => {
        document.documentElement.lang = 'sv-SE';

        expect(resolveLanguage()).toBe('sv-SE');
    });

    it('skips a default that Lime Elements has no translations for', () => {
        globalConfig.defaultLanguage = 'es';
        document.documentElement.lang = 'fi';

        expect(resolveLanguage()).toBe('fi');
    });

    it.each(['es', 'en_US', 'zz', 'sv-', 'sv-SWE'])(
        'falls back to English when the page is in %s',
        (lang) => {
            document.documentElement.lang = lang;

            expect(resolveLanguage()).toBe('en');
        }
    );

    it('does not second-guess the language of the component', () => {
        expect(resolveLanguage('es')).toBe('es');
    });

    it('treats an empty language as not set', () => {
        globalConfig.defaultLanguage = 'sv';

        expect(resolveLanguage('')).toBe('sv');
    });
});

test('every language that is supported has translations', async () => {
    const { default: translate } = await import('../global/translations');

    for (const language of SUPPORTED_LANGUAGES) {
        if (language === 'en') {
            continue;
        }

        expect(translate.get('value-not-set', language)).not.toBe(
            translate.get('value-not-set', 'en')
        );
    }
});

describe('rememberPerLanguage', () => {
    it('builds the value once for as long as the language stays the same', () => {
        const build = vi.fn((language: string) => `in ${language}`);
        const valueFor = rememberPerLanguage(build);

        expect(valueFor('sv')).toBe('in sv');
        expect(valueFor('sv')).toBe('in sv');
        expect(build).toHaveBeenCalledTimes(1);
    });

    it('builds it again when the language changes', () => {
        const build = vi.fn((language: string) => `in ${language}`);
        const valueFor = rememberPerLanguage(build);

        valueFor('sv');

        expect(valueFor('fi')).toBe('in fi');
        expect(build).toHaveBeenCalledTimes(2);
    });
});
