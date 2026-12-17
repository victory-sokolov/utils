import { createReadStream } from 'node:fs';

import { parseNdjsonLine } from '@/ndjson.js';

/** Stream NDJSON from a file, keeping only the current line and chunk in memory. */
export const streamNdjson = async function* (
    filePath: string,
    options: NonNullable<Parameters<typeof parseNdjsonLine>[2]> = {},
): AsyncGenerator<NonNullable<ReturnType<typeof parseNdjsonLine>>, void> {
    const input = createReadStream(filePath, { encoding: 'utf8' });
    let lineNumber = 0;
    let pending: string[] = [];
    try {
        for await (const chunk of input) {
            const lines = String(chunk).split('\n');
            const last = lines.pop() ?? '';
            for (const line of lines) {
                pending.push(line);
                const row = parseNdjsonLine(pending.join(''), ++lineNumber, options);
                pending = [];
                if (row) yield row;
            }
            pending.push(last);
        }
        const row = parseNdjsonLine(pending.join(''), lineNumber + 1, options);
        if (row) yield row;
    } finally {
        input.destroy();
    }
};
