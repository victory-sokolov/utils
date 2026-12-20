import { isUndefined } from './is';

const quoteField = (text: string): string => `"${text.replaceAll('"', '""')}"`;

const escapeField = (value: unknown): string => {
    if (value === null || isUndefined(value)) {
        return '';
    }

    if (typeof value === 'object') {
        return quoteField(JSON.stringify(value) ?? '');
    }

    const text = String(value);
    if (/[",\r\n]/.test(text)) {
        return quoteField(text);
    }
    return text;
};

/**
 * Serialize objects as CSV using the given columns or the first row's keys.
 * Object values are encoded as JSON. Explicit columns produce headers even with no rows.
 */
export const toCsv = <T extends object>(
    rows: readonly T[],
    columns?: readonly (keyof T)[],
): string => {
    const keys = columns ?? (Object.keys(rows[0] ?? {}) as (keyof T)[]);
    const headers = keys.map((key) => escapeField(String(key))).join(',');
    const records = rows.map((row) => keys.map((key) => escapeField(row[key])).join(','));
    return [headers, ...records].join('\n');
};
