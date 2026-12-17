export interface NdjsonLine {
    value: unknown;
    lineNumber: number;
}

export type NdjsonOptions = { onInvalid?: 'throw' | 'skip' };

/** Parse one nonblank line, reporting the original line number on error. */
export const parseNdjsonLine = (
    rawLine: string,
    lineNumber: number,
    { onInvalid = 'throw' }: NdjsonOptions = {},
): NdjsonLine | undefined => {
    const line = rawLine.trim();
    if (!line) return undefined;
    try {
        return { lineNumber, value: JSON.parse(line) as unknown };
    } catch (error) {
        if (onInvalid === 'throw') {
            throw new Error(`Line ${lineNumber}: invalid JSON`, { cause: error });
        }
        return undefined;
    }
};

/** Parse newline-delimited JSON, retaining original line numbers. */
export const parseNdjson = function* (text: string, options: NdjsonOptions = {}): Generator<NdjsonLine, void> {
    for (const [index, rawLine] of text.split('\n').entries()) {
        const row = parseNdjsonLine(rawLine, index + 1, options);
        if (row) yield row;
    }
};
