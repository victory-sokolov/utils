import * as fsSync from 'node:fs';
import * as fs from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import {
    atomicWriteFile,
    createDirIfNotExists,
    getDirectorySize,
    getFileAge,
    isFileExists,
    readDirRecursive,
    readJsonFile,
    writeJsonFile,
} from '../../src/node/file';

describe('readDirRecursive', () => {
    it('should read files from directory recursively', async () => {
        const testDir = path.join(tmpdir(), `test-utils-${Date.now()}`);
        await fs.mkdir(testDir, { recursive: true });
        await fs.writeFile(path.join(testDir, 'file1.txt'), 'content');
        await fs.mkdir(path.join(testDir, 'subdir'), { recursive: true });
        await fs.writeFile(path.join(testDir, 'subdir', 'file2.txt'), 'content');

        const files = await readDirRecursive(testDir);
        expect(files.length).toBe(2);
        expect(files.some((f) => f.endsWith('file1.txt'))).toBe(true);
        expect(files.some((f) => f.endsWith('file2.txt'))).toBe(true);

        await fs.rm(testDir, { recursive: true, force: true });
    });

    it('should handle nested subdirectories', async () => {
        const testDir = path.join(tmpdir(), `test-utils-${Date.now()}`);
        await fs.mkdir(path.join(testDir, 'a', 'b', 'c'), { recursive: true });
        await fs.writeFile(path.join(testDir, 'a', 'b', 'c', 'deep.txt'), 'content');

        const files = await readDirRecursive(testDir);
        expect(files.some((f) => f.endsWith('deep.txt'))).toBe(true);

        await fs.rm(testDir, { recursive: true, force: true });
    });

    it('should handle non-existent directory gracefully', async () => {
        await expect(readDirRecursive('/non/existent/path')).rejects.toThrow('ENOENT');
    });
});

describe('isFileExists', () => {
    it('should return true for existing file', async () => {
        const testDir = path.join(tmpdir(), `test-utils-${Date.now()}`);
        await fs.mkdir(testDir, { recursive: true });
        const testFile = path.join(testDir, 'exists.txt');
        await fs.writeFile(testFile, 'content');

        const exists = await isFileExists(testFile);
        expect(exists).toBe(true);

        await fs.rm(testDir, { recursive: true, force: true });
    });

    it('should return false for non-existent file', async () => {
        const exists = await isFileExists('/non/existent/path/file.txt');
        expect(exists).toBe(false);
    });

    it('should return true for directory path', async () => {
        const testDir = path.join(tmpdir(), `test-utils-${Date.now()}`);
        await fs.mkdir(testDir, { recursive: true });

        const exists = await isFileExists(testDir);
        expect(exists).toBe(true);

        await fs.rm(testDir, { recursive: true, force: true });
    });
});

describe('createDirIfNotExists', () => {
    it('should create directory if it does not exist', () => {
        const testDir = path.join(tmpdir(), `test-utils-${Date.now()}`);

        expect(fsSync.existsSync(testDir)).toBe(false);
        createDirIfNotExists(testDir);
        expect(fsSync.existsSync(testDir)).toBe(true);

        fsSync.rmSync(testDir, { recursive: true, force: true });
    });

    it('should not throw if directory already exists', () => {
        const testDir = path.join(tmpdir(), `test-utils-${Date.now()}`);
        fsSync.mkdirSync(testDir, { recursive: true });

        expect(() => createDirIfNotExists(testDir)).not.toThrow();

        fsSync.rmSync(testDir, { recursive: true, force: true });
    });
});

describe('file and directory operations', () => {
    let dir: string;

    beforeEach(async () => {
        dir = await fs.mkdtemp(path.join(tmpdir(), 'utils-'));
    });

    afterEach(async () => {
        await fs.rm(dir, { recursive: true, force: true });
    });

    it('atomically writes and reads JSON', async () => {
        const file = path.join(dir, 'data.json');
        await writeJsonFile(file, { a: 1 });
        expect(await readJsonFile(file)).toEqual({ a: 1 });
        await atomicWriteFile(file, '{"a":2}');
        expect(await readJsonFile(file)).toEqual({ a: 2 });
        await expect(writeJsonFile(file, undefined)).rejects.toThrow();
        await expect(readJsonFile(path.join(dir, 'missing'))).rejects.toThrow();
    });

    it('returns the file age in milliseconds', async () => {
        const file = path.join(dir, 'data.txt');
        await fs.writeFile(file, 'data');
        const info = await fs.stat(file);
        expect(await getFileAge(file, info.mtimeMs + 1000)).toBe(1000);
        expect(await getFileAge(file, info.mtimeMs - 1000)).toBe(0);
    });

    it('counts nested files without following symlinks', async () => {
        await fs.mkdir(path.join(dir, 'child'));
        await fs.writeFile(path.join(dir, 'a'), 'abc');
        await fs.writeFile(path.join(dir, 'child', 'b'), 'de');
        await fs.symlink(dir, path.join(dir, 'child', 'loop'));
        expect(await getDirectorySize(dir)).toBe(5);
        await expect(getDirectorySize(path.join(dir, 'a'))).rejects.toThrow();
    });
});
