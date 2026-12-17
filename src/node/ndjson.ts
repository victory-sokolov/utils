import { createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';

import { parseNdjsonLine } from '../ndjson';
import type { NdjsonLine, NdjsonOptions } from '../ndjson';

/** Stream NDJSON from a file, keeping only the current line in memory. */
export const streamNdjson = async function* (
    filePath: string,
    options: NdjsonOptions = {},
): AsyncGenerator<NdjsonLine, void> {
    const input = createReadStream(filePath, { encoding: 'utf8' });
    const lines = createInterface({ input, crlfDelay: Infinity });
    let lineNumber = 0;
    try {
        for await (const line of lines) {
            const row = parseNdjsonLine(line, ++lineNumber, options);
            if (row) yield row;
        }
    } finally {
        lines.close();
        input.destroy();
    }
};
