import { mkdtemp, mkdir, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';

import { atomicWriteFile, getDirectorySize, getFileAge, readJsonFile, streamNdjson, writeJsonFile } from '../../src/node';

let dir: string;
beforeEach(async () => { dir = await mkdtemp(join(tmpdir(), 'utils-')); });
afterEach(async () => { await rm(dir, { recursive: true, force: true }); });

it('atomically writes and reads JSON', async () => {
    const file = join(dir, 'data.json');
    await writeJsonFile(file, { a: 1 });
    expect(await readJsonFile(file)).toEqual({ a: 1 });
    await atomicWriteFile(file, '{"a":2}');
    expect(await readJsonFile(file)).toEqual({ a: 2 });
    expect(await getFileAge(file)).toBeGreaterThanOrEqual(0);
    await expect(writeJsonFile(file, undefined)).rejects.toThrow();
    await expect(readJsonFile(join(dir, 'missing'))).rejects.toThrow();
});

it('counts nested files without following symlinks', async () => {
    await mkdir(join(dir, 'child'));
    await writeFile(join(dir, 'a'), 'abc');
    await writeFile(join(dir, 'child', 'b'), 'de');
    await symlink(dir, join(dir, 'child', 'loop'));
    expect(await getDirectorySize(dir)).toBe(5);
    await expect(getDirectorySize(join(dir, 'a'))).rejects.toThrow();
});

it('streams NDJSON and retains original line numbers', async () => {
    const file = join(dir, 'data.ndjson');
    await writeFile(file, '1\r\n\r\ninvalid\n2');
    const rows = [];
    for await (const row of streamNdjson(file, { onInvalid: 'skip' })) rows.push(row);
    expect(rows).toEqual([{ lineNumber: 1, value: 1 }, { lineNumber: 4, value: 2 }]);
});
