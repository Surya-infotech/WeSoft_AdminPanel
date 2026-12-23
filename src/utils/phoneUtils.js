import { parsePhoneNumber } from 'react-phone-number-input';

/**
 * Normalizes any phone number string into E.164 format (e.g. +919876543210).
 * Strips whitespace, dashes, and other non-digit formatting characters.
 *
 * @param {string|null|undefined} phone
 * @returns {string}
 */
export const normalizeToE164 = (phone) => {
    if (!phone || typeof phone !== 'string') return '';
    const trimmed = phone.trim();
    if (!trimmed) return '';

    try {
        const parsed = parsePhoneNumber(trimmed);
        if (parsed && parsed.number) {
            return parsed.number;
        }
    } catch {
        // Fall back to manual sanitization if parsePhoneNumber fails on partial/raw input
    }

    if (trimmed.startsWith('+')) {
        return '+' + trimmed.slice(1).replace(/[\s\-().]/g, '');
    }

    return trimmed.replace(/[\s\-().]/g, '');
};