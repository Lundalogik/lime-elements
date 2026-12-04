import { test, expect, describe } from 'vitest';
import {
    getRequestedCount,
    getRowWidth,
    getVisibleCount,
} from './get-visible-count';

describe('getRequestedCount', () => {
    test('shows everyone when there are no more than maxVisible', () => {
        expect(getRequestedCount(3, 5)).toBe(3);
        expect(getRequestedCount(5, 5)).toBe(5);
    });

    test('shows the avatar instead of a +1 tile', () => {
        expect(getRequestedCount(6, 5)).toBe(6);
    });

    test('shows maxVisible avatars when two or more are left out', () => {
        expect(getRequestedCount(7, 5)).toBe(5);
    });

    test('shows only the +X tile when maxVisible is 0, or not a number', () => {
        expect(getRequestedCount(4, 0)).toBe(0);
        expect(getRequestedCount(4, NaN)).toBe(0);
        expect(getRequestedCount(4, -2)).toBe(0);
    });
});

describe('getVisibleCount', () => {
    test('keeps a lone avatar, since a +1 tile needs the same room', () => {
        expect(getVisibleCount(1, 5, getRowWidth(1) - 0.05)).toBe(1);
        expect(getVisibleCount(2, 5, getRowWidth(1) - 0.05)).toBe(0);
    });

    test('shows what is requested when the room is not known yet', () => {
        expect(getVisibleCount(12, 5)).toBe(5);
        expect(getVisibleCount(12, 5, 0)).toBe(5);
    });

    test('shows what is requested when everything fits', () => {
        expect(getVisibleCount(12, 5, getRowWidth(6))).toBe(5);
        expect(getVisibleCount(3, 5, getRowWidth(3))).toBe(3);
    });

    test('moves avatars to the +X tile one by one as the room shrinks', () => {
        expect(getVisibleCount(12, 5, getRowWidth(6) - 0.05)).toBe(4);
        expect(getVisibleCount(12, 5, getRowWidth(5) - 0.05)).toBe(3);
        expect(getVisibleCount(12, 5, getRowWidth(2))).toBe(1);
    });

    test('ignores a difference that is too small to see', () => {
        expect(getVisibleCount(12, 5, getRowWidth(6) - 0.005)).toBe(5);
    });

    test('shows only the +X tile when not even one avatar fits next to it', () => {
        expect(getVisibleCount(12, 5, getRowWidth(2) - 0.05)).toBe(0);
    });

    test('never leaves a single avatar behind a +1 tile', () => {
        expect(getVisibleCount(4, 4, getRowWidth(4) - 0.05)).toBe(2);
    });
});

test('a row of one needs less room than a row of two', () => {
    expect(getRowWidth(0)).toBe(0);
    expect(getRowWidth(1)).toBeLessThan(getRowWidth(2));
});
