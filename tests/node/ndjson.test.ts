import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { streamNdjson } from '../../src/node/ndjson';

describe('streamNdjson', () => {
    let dir: string;

    beforeEach(async () => {
        dir = await mkdtemp(path.join(tmpdir(), 'utils-'));
    });

    afterEach(async () => {
        await rm(dir, { recursive: true, force: true });
    });

    it('streams NDJSON and retains original line numbers', async () => {
        const file = path.join(dir, 'data.ndjson');
        await writeFile(file, '1\r\n\r\ninvalid\n2');
        const rows = [];
        for await (const row of streamNdjson(file, { onInvalid: 'skip' })) {
            rows.push(row);
        }
        expect(rows).toEqual([
            { lineNumber: 1, value: 1 },
            { lineNumber: 4, value: 2 },
        ]);
    });

    it('reports invalid JSON and missing files', async () => {
        const file = path.join(dir, 'data.ndjson');
        await writeFile(file, 'invalid');
        await expect(streamNdjson(file).next()).rejects.toThrow('Line 1');
        await expect(streamNdjson(path.join(dir, 'missing')).next()).rejects.toThrow(
            'ENOENT',
        );
    });

    it('streams records spanning multiple chunks and an unterminated final line', async () => {
        const file = path.join(dir, 'large.ndjson');
        const value = 'é'.repeat(100_000);
        await writeFile(file, `${JSON.stringify(value)}\r\n\n${JSON.stringify(value)}`);
        const rows = [];
        for await (const row of streamNdjson(file)) {
            rows.push(row);
        }
        expect(rows).toEqual([
            { lineNumber: 1, value },
            { lineNumber: 3, value },
        ]);
    });
});
