import { flip } from './object';

const htmlEscapes = {
    '"': '&quot;',
    '&': '&amp;',
    "'": '&#39;',
    '<': '&lt;',
    '>': '&gt;',
};
const htmlUnescapes = flip(htmlEscapes) as Record<string, string>;

/** Used to match HTML entities and HTML characters. */
const reUnescapedHtml = /[&<>"']/g;
const reHasUnescapedHtml = new RegExp(reUnescapedHtml.source);

const reEscapedHtml = /&(?:amp|lt|gt|quot|apos|#x[\da-fA-F]+|#\d+);/g;
const reHasEscapedHtml = new RegExp(reEscapedHtml.source);

/**
 * Remove HTML tags from the text
 * @param text Text with HTML tags
 * @returns Text with HTML tags removed
 */
export const removeHtmlTags = (text: string): string =>
    text.replaceAll(/<(?:.|\\n)*?>/g, '');

/**
 * Remove inline css styles
 * @param text HTML with inline styles
 * @returns cleaned HTML with inline styles removed
 */
export const removeInlineStyles = (text: string): string =>
    text.replaceAll(/\s*style\s*=\s*".*?"/g, '');

/**
 * Escape HTML tags to entities
 * @param str HTML string
 * @returns Escaped HTML tags
 */
export const escape = (str: string): string => {
    if (str && reHasUnescapedHtml.test(str)) {
        return str.replaceAll(
            reUnescapedHtml,
            chr => htmlEscapes[chr as keyof typeof htmlEscapes],
        );
    }
    return str || '';
};

/**
 * Unescape HTML entities
 * @param str HTML string
 * @returns Unescaped HTML entity
 */
export const unescape = (str: string): string => {
    if (str && reHasEscapedHtml.test(str)) {
        return str.replaceAll(reEscapedHtml, entity => {
            if (entity.startsWith('&#x')) {
                return String.fromCodePoint(Number.parseInt(entity.slice(3, -1), 16));
            } else if (entity.startsWith('&#')) {
                const codePoint = Math.trunc(Number(entity.slice(2, -1)));
                return String.fromCodePoint(codePoint);
            }
            return htmlUnescapes[entity] || entity;
        });
    }
    return str || '';
};

/**
 * Serialize a JSON value for raw content inside an HTML script element,
 * including JSON-LD. Unicode escapes preserve JSON values while preventing
 * literal HTML tags (especially a closing script tag) in the output.
 * Not intended for HTML attributes or executable JavaScript expressions.
 * @throws TypeError if the input cannot be represented as a JSON value.
 */
export const serializeJsonForScript = (value: unknown): string => {
    const json = JSON.stringify(value);
    if (json === undefined) {
        throw new TypeError('Expected a JSON-serializable value');
    }

    return json.replaceAll(/[<>&\u2028\u2029]/g, character =>
        '\\u' + character.charCodeAt(0).toString(16).padStart(4, '0'),
    );
};
