export interface FetchOptions extends RequestInit {
    timeout?: number;
    formatHttpError?: (response: Response) => string;
}

export interface FetchResult<T> {
    data: T;
    response: Response;
}

const fetchBody = async <T>(
    url: string,
    { timeout = 30_000, formatHttpError, signal, ...options }: FetchOptions,
    readBody: (response: Response) => Promise<T>,
): Promise<T> => {
    const controller = new AbortController();
    const abort = (): void => controller.abort(signal?.reason);
    if (signal?.aborted) {
        abort();
    } else {
        signal?.addEventListener('abort', abort, { once: true });
    }
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    try {
        const response = await fetch(url, { ...options, signal: controller.signal });
        if (!response.ok) {
            throw new Error(
                formatHttpError?.(response) ?? `HTTP ${response.status}: ${response.statusText}`,
            );
        }
        return await readBody(response);
    } finally {
        clearTimeout(timeoutId);
        signal?.removeEventListener('abort', abort);
    }
};

/** Fetch a successful JSON response with a timeout covering headers and body. */
export const fetchJson = async <T>(
    url: string,
    options: FetchOptions = {},
): Promise<FetchResult<T>> =>
    fetchBody(url, options, async response => {
        const data = (await response.json()) as T;
        return { data, response };
    });

/** Fetch a successful text response with a timeout covering headers and body. */
export const fetchText = async (url: string, options: FetchOptions = {}): Promise<string> =>
    fetchBody(url, options, response => response.text());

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
        return undefined;
    }

    if (delaySecondsPattern.test(header)) {
        const delay = Number(header) * 1000;
        return delay <= Number.MAX_SAFE_INTEGER ? delay : undefined;
    }

    if (httpDatePattern.test(header)) {
        const timestamp = Date.parse(header);
        return new Date(timestamp).toUTCString().toLowerCase() === header.toLowerCase()
            ? Math.max(0, timestamp - now)
            : undefined;
    }
    return undefined;
};
