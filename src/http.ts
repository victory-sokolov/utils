export type FetchOptions = {
    timeout?: number;
    formatHttpError?: (response: Response) => string;
} & RequestInit;

export type FetchResult<T> = {
    data: T;
    response: Response;
};

const fetchBody = async <T>(
    url: string,
    options: FetchOptions,
    readBody: (response: Response) => Promise<T>,
): Promise<T> => {
    const { timeout = 30_000, formatHttpError, signal } = options;
    const controller = new AbortController();
    // Object spread is supported by our ES2018 target and avoids mutating caller options.
    // oxlint-disable-next-line oxc/no-rest-spread-properties
    const requestOptions = { ...options, signal: controller.signal };
    delete requestOptions.timeout;
    delete requestOptions.formatHttpError;
    const abort = (): void => controller.abort(signal?.reason);
    if (signal?.aborted) {
        abort();
    } else {
        signal?.addEventListener('abort', abort, { once: true });
    }
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    try {
        const response = await fetch(url, requestOptions);
        if (!response.ok) {
            throw new Error(
                formatHttpError?.(response) ??
                    `HTTP ${response.status}: ${response.statusText}`,
            );
        }
        return await readBody(response);
    } finally {
        clearTimeout(timeoutId);
        signal?.removeEventListener('abort', abort);
    }
};

/** Fetch a successful JSON response with a timeout covering headers and body. */
export const fetchJson = <T>(
    url: string,
    options: FetchOptions = {},
): Promise<FetchResult<T>> =>
    fetchBody(url, options, async response => {
        const data = (await response.json()) as T;
        return { data, response };
    });

/** Fetch a successful text response with a timeout covering headers and body. */
export const fetchText = (url: string, options: FetchOptions = {}): Promise<string> =>
    fetchBody(url, options, response => response.text());

/** Fetch a successful binary response with a timeout covering headers and body. */
export const fetchArrayBuffer = (
    url: string,
    options: FetchOptions = {},
): Promise<ArrayBuffer> => fetchBody(url, options, response => response.arrayBuffer());

/** Calculate capped exponential retry delay, starting with attempt zero. */
export const calculateExponentialBackoff = (
    attempt: number,
    baseDelayMs: number,
    maxDelayMs: number,
): number => Math.min(baseDelayMs * 2 ** attempt, maxDelayMs);

const delaySecondsPattern = /^(?:\d+(?:\.\d*)?|\.\d+)$/;
const httpDatePattern = /^[a-z]{3}, \d{2} [a-z]{3} \d{4} \d{2}:\d{2}:\d{2} GMT$/i;

/**
 * Parse Retry-After delay seconds or an IMF-fixdate into milliseconds.
 * Past dates return zero. Missing or invalid values return undefined.
 */
export const parseRetryAfter = (
    value: string | null | undefined,
    now = Date.now(),
): number | undefined => {
    const header = value?.trim();
    if (!header) {
        return;
    }

    if (delaySecondsPattern.test(header)) {
        const delay = Number(header) * 1000;
        if (delay <= Number.MAX_SAFE_INTEGER) return delay;
        return;
    }

    if (httpDatePattern.test(header)) {
        const timestamp = Date.parse(header);
        if (new Date(timestamp).toUTCString().toLowerCase() === header.toLowerCase()) {
            return Math.max(0, timestamp - now);
        }
    }
};
