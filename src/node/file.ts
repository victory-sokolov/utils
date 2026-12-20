import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync } from 'node:fs';
import { lstat, open, readdir, readFile, rename, rm, stat } from 'node:fs/promises';
import path from 'node:path';

/**
 * Read directory recursively to get all files in the directory
 * @param dir Directory to files
 * @param initialList List of files
 * @returns List of the files from directory
 */
export const readDirRecursive = (
    dir: string,
    initialList: string[] = [],
): Promise<string[]> => {
    const exclude = new Set(['node_modules', '.venv', '.env']);

    return readdir(dir).then((files) => {
        const filePaths = files.map((file) => path.join(dir, file));

        return Promise.all(
            filePaths.map((filePath) =>
                stat(filePath).then((fileStat) => {
                    const fileName = path.basename(filePath);
                    if (fileStat.isDirectory() && !exclude.has(fileName)) {
                        return readDirRecursive(filePath, []);
                    }
                    return [filePath];
                }),
            ),
        ).then((results) => {
            const allFiles = results.flat();
            return [...initialList, ...allFiles];
        });
    });
};

/**
 * Check if specified file exists
 * @param filePath File path
 * @returns True if file exists otherwise false
 */
export const isFileExists = (filePath: string): Promise<boolean> =>
    stat(filePath)
        .then(() => true)
        .catch(() => false);

/**
 * Create directory if not exists
 * @param dir
 */
export const createDirIfNotExists = (dir: string): void => {
    // This helper intentionally preserves its synchronous API for existing callers.
    // oxlint-disable-next-line node/no-sync
    if (!existsSync(dir)) {
        // oxlint-disable-next-line node/no-sync
        mkdirSync(dir, { recursive: true });
    }
};

/** Read and parse JSON. I/O and malformed JSON errors propagate to the caller. */
export const readJsonFile = async (filePath: string): Promise<unknown> =>
    JSON.parse(await readFile(filePath, 'utf8')) as unknown;

/** Write via a uniquely named temporary sibling and atomically rename it. */
export const atomicWriteFile = async (
    filePath: string,
    data: string | Uint8Array,
): Promise<void> => {
    const temp = path.join(
        path.dirname(filePath),
        `.${path.basename(filePath)}.${randomUUID()}.tmp`,
    );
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
export const writeJsonFile = async (
    filePath: string,
    data: unknown,
    pretty = true,
): Promise<void> => {
    const content = JSON.stringify(data, null, Number(pretty) * 2);
    if (typeof content !== 'string')
        throw new TypeError('Value is not JSON serializable');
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
