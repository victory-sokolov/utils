import { describe, expect, it } from 'vitest';

import { parseNdjson, parseNdjsonLine } from '../src/ndjson';

describe('parseNdjsonLine', () => {
    it('parses JSON and retains its line number', () => {
        expect(parseNdjsonLine(' {"a":2} ', 4)).toEqual({
            value: { a: 2 },
            lineNumber: 4,
        });
    });

    it('ignores blank lines', () => {
        expect(parseNdjsonLine(' ', 1)).toBeUndefined();
    });
});

describe('parseNdjson', () => {
    it('preserves original line numbers when skipping invalid lines', () => {
        expect([...parseNdjson('1\n\ninvalid\n{"a":2}', { onInvalid: 'skip' })]).toEqual([
            { value: 1, lineNumber: 1 },
            { value: { a: 2 }, lineNumber: 4 },
        ]);
    });

    it('reports the line number of invalid JSON', () => {
        expect(() => [...parseNdjson('invalid')]).toThrow('Line 1');
    });
});
