import { getBadgeText } from './get-badge-props';

describe('getBadgeText()', () => {
    it('gives the full number, followed by the description', () => {
        expect(
            getBadgeText({ label: 1234, description: 'unread emails' })
        ).toBe('1234 unread emails');
    });

    it('keeps a zero', () => {
        expect(getBadgeText({ label: 0, description: 'unread emails' })).toBe(
            '0 unread emails'
        );
    });

    it('gives the description of a dot', () => {
        expect(getBadgeText({ description: 'New activity' })).toBe(
            'New activity'
        );
    });

    it('gives an empty string when there is nothing to read', () => {
        expect(getBadgeText({})).toBe('');
        expect(getBadgeText({ label: '' })).toBe('');
    });
});
