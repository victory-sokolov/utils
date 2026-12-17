import { randomUUID } from 'node:crypto';
import { lstat, open, readdir, readFile, rename, rm } from 'node:fs/promises';
import path from 'node:path';

/** Read and parse JSON. I/O and malformed JSON errors propagate to the caller. */
export const readJsonFile = async (filePath: string): Promise<unknown> =>
    JSON.parse(await readFile(filePath, 'utf8')) as unknown;

/** Write via a uniquely named temporary sibling and atomically rename it. */
export const atomicWriteFile = async (filePath: string, data: string | Uint8Array): Promise<void> => {
    const temp = path.join(path.dirname(filePath), `.${path.basename(filePath)}.${randomUUID()}.tmp`);
    const handle = await open(temp, 'wx', 0o600);
    try {
        try {
            await handle.writeFile(data);
            await handle.sync();
        } finally {
            await handle.close();
        }
        await rename(temp, filePath);
    } finally {
        await rm(temp, { force: true });
    }
};

/** Serialize JSON and atomically replace a file; parent directory must exist. */
export const writeJsonFile = async (filePath: string, data: unknown, pretty = true): Promise<void> => {
    let content: string | undefined;
    if (pretty) {
        content = JSON.stringify(data, null, 2);
    } else {
        content = JSON.stringify(data);
    }
    if (typeof content !== 'string') throw new TypeError('Value is not JSON serializable');
    await atomicWriteFile(filePath, content);
};

/** Age in milliseconds since last modification (never negative). */
export const getFileAge = async (filePath: string, now = Date.now()): Promise<number> => {
    const info = await lstat(filePath);
    return Math.max(0, now - info.mtimeMs);
};

/** Sum logical regular-file bytes recursively, without following symbolic links. */
export const getDirectorySize = async (directory: string): Promise<number> => {
    const info = await lstat(directory);
    if (!info.isDirectory()) throw new TypeError('Expected a directory');
    let size = 0;
    const entries = await readdir(directory, { withFileTypes: true });
    for (const entry of entries) {
        const filePath = path.join(directory, entry.name);
        // Bound filesystem concurrency rather than opening every entry at once.
        // oxlint-disable-next-line no-await-in-loop
        const entryInfo = await lstat(filePath);
        if (entryInfo.isDirectory()) {
            // oxlint-disable-next-line no-await-in-loop
            size += await getDirectorySize(filePath);
        } else if (entryInfo.isFile()) {
            size += entryInfo.size;
        }
    }
    return size;
};
