import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
    addDays,
    cronToDateTime,
    dateRangeGenerator,
    dateTimeToCron,
    dateWithTimeStamp,
    daysBetween,
    endOfDay,
    formatDate,
    formatDuration,
    formatLocalizedDate,
    getMonthFirstDay,
    getMonthLastDay,
    getMonthList,
    getTimeZone,
    getWeekFirstDay,
    getWeekLastDay,
    isWeekday,
    secondsInDays,
    startOfDay,
    timeAgo,
    timestamp,
    timestampIso,
    timestampToDate,
    toLongDate,
    toUtc,
} from '../src/date';

describe('test date utils', () => {
    describe('getMonthList', () => {
        it('month names', () => {
            expect(getMonthList()).toStrictEqual([
                'January',
                'February',
                'March',
                'April',
                'May',
                'June',
                'July',
                'August',
                'September',
                'October',
                'November',
                'December',
            ]);
        });
    });

    describe('dateWithTimeStamp', () => {
        it('date with timestamp', () => {
            const date = new Date(Date.UTC(2022, 11, 30, 13, 30, 30));
            expect(dateWithTimeStamp(date)).toBe('2022-12-30-13-30-30');
        });
    });

    describe('getWeekLastDay', () => {
        it('last day of week', () => {
            expect(getWeekLastDay(new Date(2022, 11, 30)).getTime()).toBe(
                new Date(2022, 11, 31).getTime(),
            );
        });
    });

    describe('getWeekFirstDay', () => {
        it('first day of week', () => {
            expect(getWeekFirstDay(new Date(2022, 11, 30)).getTime()).toBe(
                new Date(2022, 11, 26).getTime(),
            );
        });

        it('returns the preceding Monday for Sunday dates', () => {
            expect(getWeekFirstDay(new Date(2022, 11, 25)).getTime()).toBe(
                new Date(2022, 11, 19).getTime(),
            );
        });
    });

    describe('getMonthLastDay', () => {
        it('last day of month', () => {
            expect(getMonthLastDay(new Date(2022, 11, 30)).getTime()).toBe(
                new Date(2022, 11, 31).getTime(),
            );
        });
    });

    describe('getMonthFirstDay', () => {
        it('first day of month', () => {
            expect(getMonthFirstDay(new Date(2022, 11, 30)).getTime()).toBe(
                new Date(2022, 11, 1).getTime(),
            );
        });
    });

    describe('isWeekday', () => {
        it('weekday', () => {
            expect(isWeekday(new Date(2022, 11, 28))).toBe(true);
        });

        it('weekend', () => {
            expect(isWeekday(new Date(2022, 11, 5))).toBe(true);
            expect(isWeekday(new Date(2022, 11, 10))).toBe(false);
        });
    });

    describe('toLongDate', () => {
        it('should return a long date string in the format of Month Day, Year', () => {
            expect(toLongDate('2022-01-01')).toBe('January 1, 2022');
        });

        it('toLongDate throws an error for an invalid date', () => {
            const date = 'invalid date';
            expect(() => {
                toLongDate(date);
            }).toThrow(`Invalid date provided: ${date}`);
        });
    });

    describe('dateTimeToCron', () => {
        it('returns the correct cron format', () => {
            const testDate = new Date('2023-08-18T12:34:00Z');
            const expectedCronFormat = '34 12 18 8 5';
            const result = dateTimeToCron(testDate);

            expect(result).toBe(expectedCronFormat);
        });
    });

    describe('cronToDateTime', () => {
        beforeEach(() => {
            vi.useFakeTimers();
        });

        afterEach(() => {
            vi.restoreAllMocks();
        });

        it('should return the correct next date for a future cron expression', () => {
            vi.setSystemTime(new Date('2023-08-01T10:00:00Z'));

            const cronExpression = '34 12 18 8 5';
            const expectedNextDate = new Date('2023-08-18T12:34:00Z');

            const result = cronToDateTime(cronExpression);
            expect(result.toISOString()).toBe(expectedNextDate.toISOString());
        });

        it('should adjust to the next year if the calculated date is in the past', () => {
            vi.setSystemTime(new Date('2023-08-20T10:00:00Z'));

            const cronExpression = '34 12 18 8 5';
            const expectedNextDate = new Date('2024-08-23T12:34:00Z');

            const result = cronToDateTime(cronExpression);
            expect(result.toISOString()).toBe(expectedNextDate.toISOString());
        });

        it('should correctly handle day of week adjustment', () => {
            vi.setSystemTime(new Date('2023-08-01T10:00:00Z'));

            const cronExpression = '0 12 * 8 1';
            const expectedNextDate = new Date('2023-08-07T12:00:00Z');

            const result = cronToDateTime(cronExpression);
            expect(result.toISOString()).toBe(expectedNextDate.toISOString());
        });

        it('should handle different cron parts correctly', () => {
            vi.setSystemTime(new Date('2023-01-01T00:00:00Z'));

            const cronExpression = '30 15 10 3 2';
            const expectedNextDate = new Date('2023-03-14T15:30:00Z');

            const result = cronToDateTime(cronExpression);
            expect(result.toISOString()).toBe(expectedNextDate.toISOString());
        });
    });

    describe('timestampToDate', () => {
        beforeEach(() => {
            vi.useFakeTimers();
        });

        afterEach(() => {
            vi.restoreAllMocks();
        });

        it('should convert a numeric timestamp to YYYY-MM-DD format', () => {
            const timestamp = 1_672_531_200_000;
            expect(timestampToDate(timestamp)).toBe('2023-01-01');
        });

        it('should convert a string timestamp to YYYY-MM-DD format', () => {
            const timestamp = '1672531200000';
            expect(timestampToDate(timestamp)).toBe('2023-01-01');
        });

        it('should pad month and day with leading zeros', () => {
            const timestamp = 1_672_531_200_000;
            expect(timestampToDate(timestamp)).toBe('2023-01-01');
        });
    });

    describe('formatDate', () => {
        it('should format a valid Date object to YYYY-MM-DD format', () => {
            const date = new Date('2023-03-08T10:00:00Z');
            expect(formatDate(date)).toBe('2023-03-08');
        });

        it('should return undefined if no date is provided', () => {
            expect(formatDate()).toBeUndefined();
            expect(formatDate(null as any)).toBeUndefined();
        });

        it('should pad month and day with leading zeros', () => {
            const date = new Date('2023-01-01T00:00:00Z');
            expect(formatDate(date)).toBe('2023-01-01');
        });
    });

    describe('secondsInDays', () => {
        it('should convert days to seconds correctly', () => {
            expect(secondsInDays(1)).toBe(86_400);
            expect(secondsInDays(5)).toBe(432_000);
            expect(secondsInDays(0)).toBe(0);
        });
    });

    describe('timeAgo', () => {
        beforeEach(() => {
            vi.useFakeTimers();
        });

        afterEach(() => {
            vi.restoreAllMocks();
        });

        it('should return "just now" for dates less than 10 seconds ago', () => {
            const now = new Date('2023-01-01T12:00:00Z');
            vi.setSystemTime(now);
            const date = new Date(now.getTime() - 5 * 1000);
            expect(timeAgo(date)).toBe('just now');
        });

        it('should return "X seconds ago" for dates between 10 and 59 seconds ago', () => {
            const now = new Date('2023-01-01T12:00:00Z');
            vi.setSystemTime(now);
            const date = new Date(now.getTime() - 15 * 1000);
            expect(timeAgo(date)).toBe('15 seconds ago');
        });

        it('should return "X minutes ago" for dates between 1 and 59 minutes ago', () => {
            const now = new Date('2023-01-01T12:00:00Z');
            vi.setSystemTime(now);
            const date = new Date(now.getTime() - 2 * 60 * 1000);
            expect(timeAgo(date)).toBe('2 minutes ago');
        });

        it('should return "X hours ago" for dates between 1 and 23 hours ago', () => {
            const now = new Date('2023-01-01T12:00:00Z');
            vi.setSystemTime(now);
            const date = new Date(now.getTime() - 3 * 3600 * 1000);
            expect(timeAgo(date)).toBe('3 hours ago');
        });

        it('should return "X days ago" for dates between 1 and 29 days ago', () => {
            const now = new Date('2023-01-01T12:00:00Z');
            vi.setSystemTime(now);
            const date = new Date(now.getTime() - 4 * 86_400 * 1000);
            expect(timeAgo(date)).toBe('4 days ago');
        });

        it('should return "X months ago" for dates between 1 and 11 months ago', () => {
            const now = new Date('2023-01-01T12:00:00Z');
            vi.setSystemTime(now);
            const date = new Date(now.getTime() - 2 * 30 * 86_400 * 1000);
            expect(timeAgo(date)).toBe('2 months ago');
        });

        it('should return "X years ago" for dates 1 year or more ago', () => {
            const now = new Date('2023-01-01T12:00:00Z');
            vi.setSystemTime(now);
            const date = new Date(now.getTime() - 2 * 365 * 86_400 * 1000);
            expect(timeAgo(date)).toBe('2 years ago');
        });
    });

    describe('getTimeZone', () => {
        it('should return the correct timezone for a given language', () => {
            const spy = vi.spyOn(Intl, 'DateTimeFormat').mockImplementation(function () {
                return {
                    resolvedOptions: () => ({ timeZone: 'America/New_York' }),
                };
            } as any);

            expect(getTimeZone('en-US')).toBe('America/New_York');
            expect(spy).toHaveBeenCalledWith('en-US');

            spy.mockRestore();
        });
    });

    describe('timestamp', () => {
        beforeEach(() => {
            vi.useFakeTimers();
        });

        afterEach(() => {
            vi.restoreAllMocks();
        });

        it('should return the current timestamp', () => {
            const now = 1_672_531_200_000;
            vi.setSystemTime(now);
            expect(timestamp()).toBe(now);
        });
    });

    describe('timestampIso', () => {
        it('should return a string in ISO 8601 format', () => {
            const isoRegex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}.\d{3}Z$/;
            expect(timestampIso()).toMatch(isoRegex);
        });
    });

    describe('dateRangeGenerator', () => {
        it('should generate a range of dates', () => {
            const startDate = new Date('2023-08-01');
            const endDate = new Date('2023-08-05');
            const step = 1;
            const dateGenerator = dateRangeGenerator(startDate, endDate, step);

            const expectedDates = [
                new Date('2023-08-01'),
                new Date('2023-08-02'),
                new Date('2023-08-03'),
                new Date('2023-08-04'),
            ];

            for (const expectedDate of expectedDates) {
                const generatedDate = dateGenerator.next().value;
                expect(generatedDate).toStrictEqual(expectedDate);
            }

            const lastGeneratedDate = dateGenerator.next().value;
            expect(lastGeneratedDate).toBeUndefined();
        });
    });

    describe('toUtc function', () => {
        it('should preserve UTC time when given an ISO string', () => {
            const timestamp = '2025-01-19T16:15:00+02:00';
            const expected = new Date(timestamp).toISOString();

            const result = toUtc(timestamp);
            expect(result).toBe(expected);
        });

        it('should handle local date string', () => {
            const localDateString = '2025-01-19T16:15:00';
            const expected = new Date(localDateString).toISOString();
            const result = toUtc(localDateString);
            expect(result).toBe(expected);
        });

        it('should handle invalid date string and return "Invalid Date"', () => {
            const exc = 'Invalid date string provided';
            expect(() => toUtc('invalid-date')).toThrow(exc);
            expect(() => toUtc('')).toThrow(exc);
        });

        it('should handle Date object input', () => {
            const dateObj = new Date('2025-01-19T16:15:00');
            const result = toUtc(dateObj);
            expect(result).toBe(dateObj.toISOString());
        });
    });
});

describe('addDays', () => {
    it('adds calendar days across a year boundary without mutating the input', () => {
        const date = new Date(2026, 11, 31, 12);
        const next = addDays(date, 1);
        expect(next.getFullYear()).toBe(2027);
        expect(next.getDate()).toBe(1);
        expect(date.getDate()).toBe(31);
    });

    it('rejects fractional days', () => {
        expect(() => addDays(new Date(2026, 11, 31), 0.5)).toThrow();
    });

    it('preserves the instant when adding zero days during a rollback', () => {
        vi.stubEnv('TZ', 'America/Santiago');
        try {
            const date = new Date('2026-04-05T03:30:00Z');
            const result = addDays(date, 0);
            expect(result).not.toBe(date);
            expect(result.toISOString()).toBe('2026-04-05T03:30:00.000Z');
        } finally {
            vi.unstubAllEnvs();
        }
    });
});

describe('daysBetween', () => {
    it('returns the signed difference between calendar dates', () => {
        const date = new Date(2026, 11, 31, 12);
        const next = addDays(date, 1);
        expect(daysBetween(date, next)).toBe(1);
        expect(daysBetween(next, date)).toBe(-1);
    });
});

describe('startOfDay', () => {
    it('returns local midnight without mutating the input', () => {
        const date = new Date(2026, 11, 31, 12);
        expect(startOfDay(date)).toEqual(new Date(2026, 11, 31));
        expect(date.getHours()).toBe(12);
    });
});

describe('endOfDay', () => {
    it('returns the final millisecond of the local day', () => {
        const date = new Date(2026, 11, 31, 12);
        expect(endOfDay(date)).toEqual(new Date(2026, 11, 31, 23, 59, 59, 999));
        expect(date.getHours()).toBe(12);
    });

    it('includes the repeated hour before a midnight rollback', () => {
        vi.stubEnv('TZ', 'America/Santiago');
        try {
            const date = new Date('2026-04-04T15:00:00Z');
            expect(endOfDay(date).toISOString()).toBe('2026-04-05T03:59:59.999Z');
            expect(date.toISOString()).toBe('2026-04-04T15:00:00.000Z');
        } finally {
            vi.unstubAllEnvs();
        }
    });
});

describe('formatDuration', () => {
    it('formats milliseconds into a compact duration', () => {
        expect(formatDuration(90_061_000)).toBe('1d 1h 1m 1s');
        expect(formatDuration(0)).toBe('0s');
        expect(() => formatDuration(-1)).toThrow();
    });
});

describe('formatLocalizedDate', () => {
    it('formats a date using explicit Intl options', () => {
        expect(
            formatLocalizedDate('2026-01-01T00:00:00Z', {
                year: 'numeric',
                timeZone: 'UTC',
            }),
        ).toBe('2026');
    });
});
