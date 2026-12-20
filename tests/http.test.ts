import { afterEach, describe, expect, it, vi } from 'vitest';

import {
    calculateExponentialBackoff,
    fetchJson,
    fetchText,
    parseRetryAfter,
} from '../src/http';

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('fetchJson and fetchText', () => {
    it('returns parsed JSON and the original response', async () => {
        const response = new Response('{"ok":true}', { status: 201 });
        const fetchMock = vi.fn().mockResolvedValue(response);
        vi.stubGlobal('fetch', fetchMock);
        const result = await fetchJson<{ ok: boolean }>('https://example.com', {
            method: 'POST',
            body: '{}',
            headers: { 'Content-Type': 'application/json' },
        });
        expect(result).toEqual({ data: { ok: true }, response });
        expect(fetchMock).toHaveBeenCalledWith(
            'https://example.com',
            expect.objectContaining({ method: 'POST', body: '{}' }),
        );
    });

    it('reads text and supports default and custom HTTP errors', async () => {
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('hello')));
        await expect(fetchText('https://example.com')).resolves.toBe('hello');

        vi.stubGlobal(
            'fetch',
            vi
                .fn()
                .mockResolvedValue(
                    new Response('error', { status: 429, statusText: 'Busy' }),
                ),
        );
        await expect(fetchText('https://example.com')).rejects.toThrow('HTTP 429: Busy');
        await expect(
            fetchJson('https://example.com', {
                formatHttpError: (result) => 'Retry ' + result.status,
            }),
        ).rejects.toThrow('Retry 429');
    });

    it('propagates malformed JSON errors', async () => {
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('invalid')));
        await expect(fetchJson('https://example.com')).rejects.toThrow();
    });

    it('honors caller cancellation, including already-aborted signals', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(
                (_url: string, options: RequestInit) =>
                    new Promise<Response>((_resolve, reject) => {
                        const signal = options.signal;
                        if (signal?.aborted) {
                            reject(signal.reason);
                        } else {
                            signal?.addEventListener(
                                'abort',
                                () => reject(signal.reason),
                                {
                                    once: true,
                                },
                            );
                        }
                    }),
            ),
        );
        const controller = new AbortController();
        const reason = new Error('cancelled');
        const pending = fetchText('https://example.com', { signal: controller.signal });
        controller.abort(reason);
        await expect(pending).rejects.toBe(reason);
        await expect(
            fetchText('https://example.com', { signal: controller.signal }),
        ).rejects.toBe(reason);
    });

    it('enforces timeout during response body consumption', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(async (_url: string, options: RequestInit) => {
                const body = new ReadableStream<Uint8Array>({
                    start(controller) {
                        const signal = options.signal;
                        signal?.addEventListener(
                            'abort',
                            () => controller.error(signal.reason),
                            {
                                once: true,
                            },
                        );
                    },
                });
                return new Response(body);
            }),
        );
        await expect(
            fetchText('https://example.com', { timeout: 10 }),
        ).rejects.toMatchObject({
            name: 'AbortError',
        });
    });
});

describe('calculateExponentialBackoff', () => {
    it('doubles the delay without exceeding the cap', () => {
        expect(calculateExponentialBackoff(0, 100, 500)).toBe(100);
        expect(calculateExponentialBackoff(2, 100, 500)).toBe(400);
        expect(calculateExponentialBackoff(3, 100, 500)).toBe(500);
    });
});

describe('parseRetryAfter', () => {
    const now = Date.UTC(2026, 11, 3, 10, 0, 0);

    it('converts delay seconds to milliseconds', () => {
        expect(parseRetryAfter('0')).toBe(0);
        expect(parseRetryAfter(' 1.5 ')).toBe(1500);
    });

    it('supports valid HTTP dates and clamps past dates to zero', () => {
        expect(parseRetryAfter('Thu, 03 Dec 2026 10:00:02 GMT', now)).toBe(2000);
        expect(parseRetryAfter('Thu, 03 Dec 2026 09:59:59 GMT', now)).toBe(0);
    });

    it.each([
        null,
        undefined,
        '',
        '  ',
        '-1',
        'invalid',
        '3 seconds',
        'Fri, 03 Dec 2026 10:00:02 GMT',
    ])('rejects invalid Retry-After value %s', (value) => {
        expect(parseRetryAfter(value, now)).toBeUndefined();
    });
});
