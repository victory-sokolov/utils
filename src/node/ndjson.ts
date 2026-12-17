import { createReadStream } from 'node:fs';

import { parseNdjsonLine, type NdjsonLine, type NdjsonOptions } from '@/ndjson.js';

/** Stream NDJSON from a file, keeping only the current line and chunk in memory. */
export const streamNdjson = async function* (
    filePath: string,
    options: NdjsonOptions = {},
): AsyncGenerator<NdjsonLine, void> {
    const input = createReadStream(filePath, { encoding: 'utf8' });
    let lineNumber = 0;
    let pending = '';
    try {
        for await (const chunk of input) {
            const lines = (pending + String(chunk)).split('\n');
            pending = lines.pop() ?? '';
            for (const line of lines) {
                const row = parseNdjsonLine(line, ++lineNumber, options);
                if (row) yield row;
            }
        }
        const row = parseNdjsonLine(pending, lineNumber + 1, options);
        if (row) yield row;
    } finally {
        input.destroy();
    }
};
