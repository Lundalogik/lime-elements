import { getBadgeProps, getBadgeText, hasBadge } from './get-badge-props';

describe('getBadgeProps()', () => {
    it('passes a number on as the label', () => {
        expect(getBadgeProps(5)).toEqual({ label: 5 });
    });

    it('passes a string on as the label', () => {
        expect(getBadgeProps('NEW')).toEqual({ label: 'NEW' });
    });

    it('passes on nothing for no badge', () => {
        expect(getBadgeProps(undefined)).toEqual({ label: undefined });
    });

    it('passes on the label and the description of a Badge', () => {
        expect(
            getBadgeProps({ label: 5, description: 'unread emails' })
        ).toEqual({
            label: 5,
            description: 'unread emails',
            style: undefined,
        });
    });

    it('passes on both colors as the CSS properties of the badge', () => {
        expect(
            getBadgeProps({
                label: 5,
                color: 'white',
                backgroundColor: 'red',
            }).style
        ).toEqual({
            '--badge-text-color': 'white',
            '--badge-background-color': 'red',
        });
    });

    it('passes on the maximum width as a CSS property of the badge', () => {
        expect(getBadgeProps({ label: 5, maxWidth: '5rem' }).style).toEqual({
            '--badge-max-width': '5rem',
        });
    });

    it('sets only the color that is given', () => {
        expect(getBadgeProps({ backgroundColor: 'red' }).style).toEqual({
            '--badge-background-color': 'red',
        });
        expect(getBadgeProps({ color: 'white' }).style).toEqual({
            '--badge-text-color': 'white',
        });
    });

    it('sets no style for empty colors', () => {
        expect(
            getBadgeProps({ color: '', backgroundColor: '' }).style
        ).toBeUndefined();
    });
});

describe('hasBadge()', () => {
    it.each([[5], ['NEW'], [{ label: 5 }], [{ label: 'NEW' }]])(
        'has a badge for %j',
        (badge) => {
            expect(hasBadge(badge)).toBe(true);
        }
    );

    it('has a badge for a dot that has a description', () => {
        expect(hasBadge({ description: 'New activity' })).toBe(true);
    });

    it.each([[undefined], [0], ['']])('has no badge for %j', (badge) => {
        expect(hasBadge(badge)).toBe(false);
    });

    it('has no badge for a label that is 0, also with a description', () => {
        expect(hasBadge({ label: 0 })).toBe(false);
        expect(hasBadge({ label: 0, description: 'unread emails' })).toBe(
            false
        );
    });

    it('has no badge for a Badge that has nothing to show or read', () => {
        expect(hasBadge({})).toBe(false);
        expect(hasBadge({ label: '' })).toBe(false);
    });
});

describe('getBadgeText()', () => {
    it('gives the full number, followed by the description', () => {
        expect(
            getBadgeText({ label: 1234, description: 'unread emails' })
        ).toBe('1234 unread emails');
    });

    it('gives the label of a number or a string alone', () => {
        expect(getBadgeText(1234)).toBe('1234');
        expect(getBadgeText('NEW')).toBe('NEW');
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
        expect(getBadgeText(undefined)).toBe('');
        expect(getBadgeText({})).toBe('');
        expect(getBadgeText({ label: '' })).toBe('');
    });
});
