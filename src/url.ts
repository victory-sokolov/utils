/**
 * Validate url
 * @param url URL to validate
 * @returns True if valid url
 */
export const isValidUrl = (url: string): boolean => {
    const urlPattern =
        /^(?:https?:\/\/)?(?:(?:(?:[a-z\d](?:[a-z\d-]*[a-z\d])?)\.)+[a-z]{2,}|(?:\d{1,3}\.){3}\d{1,3})(?::\d+)?(?:\/[-\w%.~+]*)*(?:\?[;&\w%.~+=-]*)?(?:#[-\w]*)?$/i;
    return urlPattern.test(url);
};

/**
 * Add trailing slash to url
 * @param url URL to add trailing slash
 * @returns URL with trailing slash added
 */
export const addTrailingSlash = (url: string): string => url.replace(/\/?$/, '/');

/**
 * Get query parameters from URL
 * @param url URL to extract query params from
 * @returns Object with query parameters
 */
export const getQueryParams = (url: string): Record<string, string> => {
    const queryStart = url.indexOf('?');
    if (queryStart === -1) {
        return {};
    }
    const queryString = url.slice(queryStart + 1).split('#', 1)[0] ?? '';
    const params = new URLSearchParams(queryString);
    const result: Record<string, string> = {};
    for (const [key, value] of params) {
        result[key] = value;
    }
    return result;
};

/**
 * Build query string from params object
 * @param params Object with query parameters
 * @returns Query string
 */
export const buildQueryString = (params: Record<string, string | number>): string => {
    const searchParams = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
        searchParams.append(key, String(value));
    }
    return searchParams.toString();
};

const removeQueryParamCore = (url: string, param: string): string => {
    const queryStart = url.indexOf('?');
    if (queryStart === -1) {
        return url;
    }
    const hashStart = url.indexOf('#', queryStart);
    let suffix = '';
    let queryEnd = url.length;
    if (hashStart !== -1) {
        suffix = url.slice(hashStart);
        queryEnd = hashStart;
    }
    const query = url.slice(queryStart + 1, queryEnd);
    const params = new URLSearchParams(query);
    if (!params.has(param)) return url;
    params.delete(param);
    const newQuery = params.toString();
    const base = url.slice(0, queryStart);
    if (newQuery) {
        return `${base}?${newQuery}${suffix}`;
    }
    return `${base}${suffix}`;
};

/**
 * Remove query parameter from URL
 * @param url URL to remove param from
 * @param param Parameter name to remove
 * @returns URL without the specified parameter
 */
export const removeQueryParam = (url: string, param: string): string => {
    try {
        return removeQueryParamCore(url, param);
    } catch {
        return url;
    }
};

/**
 * Get domain from URL
 * @param url URL to extract domain from
 * @returns Domain string
 */
export const getUrlDomain = (url: string): string => {
    try {
        const urlObj = new URL(url);
        return urlObj.hostname;
    } catch {
        return '';
    }
};

/** Normalize an absolute HTTP(S) URL using the standard URL parser. */
export const normalizeUrl = (value: string): string => {
    const url = new URL(value.trim());
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
        throw new TypeError('Expected an HTTP(S) URL');
    }
    return url.href;
};

/** Join path segments onto an HTTP(S) base, preserving its query and fragment. */
export const joinUrl = (base: string, ...segments: string[]): string => {
    const url = new URL(normalizeUrl(base));
    const suffix = segments.map(segment => segment.replaceAll(/^\/+|\/+$/g, '')).filter(Boolean);
    if (suffix.length > 0) {
        url.pathname = [url.pathname.replace(/\/+$/, ''), ...suffix].join('/');
    }
    return url.href;
};

/** Alias for the existing hostname extractor. */
export const extractDomain = getUrlDomain;

/** Remove common marketing parameters without removing unrelated query values. */
export const removeTrackingParams = (value: string): string => {
    const url = new URL(normalizeUrl(value));
    const tracking = new Set(['gclid', 'fbclid', 'msclkid', 'dclid', 'ttclid', 'mc_cid', 'mc_eid']);
    // Snapshot keys before deleting parameters to avoid skipping adjacent entries.
    const keys = Array.from(url.searchParams.keys());
    for (const key of keys) {
        if (key.toLowerCase().startsWith('utm_') || tracking.has(key.toLowerCase())) {
            url.searchParams.delete(key);
        }
    }
    return url.href;
};

/** Check whether an HTTP(S) link resolves to a different origin from the base. */
export const isExternalUrl = (value: string, base: string): boolean => {
    try {
        const origin = new URL(normalizeUrl(base));
        const url = new URL(value, origin);
        return ['http:', 'https:'].includes(url.protocol) && url.origin !== origin.origin;
    } catch {
        return false;
    }
};
