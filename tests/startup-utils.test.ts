import { describe, expect, it } from 'vitest';

import { addDays, daysBetween, endOfDay, extractDomain, formatDuration, formatLocalizedDate, isExternalUrl, joinUrl, normalizeUrl, parseNdjson, removeTrackingParams, startOfDay } from '../src';

describe('startup URL helpers', () => {
    it('normalizes and joins absolute URLs', () => {
        expect(normalizeUrl(' HTTPS://Example.com:443/a ')).toBe('https://example.com/a');
        expect(() => normalizeUrl('file:///tmp/a')).toThrow();
        expect(joinUrl('https://example.com/api?x=1#h', '/v1/', 'users')).toBe('https://example.com/api/v1/users?x=1#h');
        expect(extractDomain('https://example.com/x')).toBe('example.com');
    });
    it('preserves useful query parameters and compares origins', () => {
        expect(removeTrackingParams('https://example.com/?utm_source=x&gclid=y&id=1#h')).toBe('https://example.com/?id=1#h');
        expect(isExternalUrl('/x', 'https://example.com')).toBe(false);
        expect(isExternalUrl('//other.com', 'https://example.com')).toBe(true);
        expect(isExternalUrl('mailto:a@example.com', 'https://example.com')).toBe(false);
        expect(isExternalUrl('x', 'invalid')).toBe(false);
    });
});

describe('startup date helpers', () => {
    it('uses local calendar dates without mutating input', () => {
        const date = new Date(2026, 11, 31, 12);
        const next = addDays(date, 1);
        expect(next.getDate()).toBe(1);
        expect(date.getDate()).toBe(31);
        expect(daysBetween(date, next)).toBe(1);
        expect(daysBetween(next, date)).toBe(-1);
        expect(startOfDay(date).getHours()).toBe(0);
        expect(endOfDay(date).getMilliseconds()).toBe(999);
        expect(() => addDays(date, 0.5)).toThrow();
    });
    it('formats durations and locale-specific dates', () => {
        expect(formatDuration(90_061_000)).toBe('1d 1h 1m 1s');
        expect(formatDuration(0)).toBe('0s');
        expect(() => formatDuration(-1)).toThrow();
        expect(formatLocalizedDate('2026-01-01T00:00:00Z', { year: 'numeric', timeZone: 'UTC' })).toBe('2026');
    });
});

it('parses NDJSON with line numbers and explicit invalid-line handling', () => {
    expect([...parseNdjson('1\n\ninvalid\n{"a":2}', { onInvalid: 'skip' })]).toEqual([
        { value: 1, lineNumber: 1 }, { value: { a: 2 }, lineNumber: 4 },
    ]);
    expect(() => [...parseNdjson('invalid')]).toThrow('Line 1');
});
