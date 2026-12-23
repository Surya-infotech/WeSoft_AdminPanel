/**
 * Resolves an audit log category enum value to its localized label.
 * @param {string} category - Audit category value
 * @param {Object} translations - Translation dictionary from LanguageContext
 * @returns {string}
 */
export const getAuditCategoryLabel = (category, translations = {}) => {
    const key = String(category || 'System').trim().toLowerCase();
    const map = {
        all: translations.allcategories,
        users: translations.Users,
        subscriptions: translations.subscriptions,
        settings: translations.settings,
        security: translations.security,
        exports: translations.exports,
        system: translations.System,
    };
    return map[key] || category || translations.System;
};

/**
 * Returns localized category filter options for the Audit Logs page.
 * @param {Object} translations - Translation dictionary from LanguageContext
 * @returns {Array<{value: string, label: string}>}
 */
export const getAuditCategoryOptions = (translations = {}) => [
    { value: 'All', label: translations.allcategories },
    { value: 'Users', label: translations.Users },
    { value: 'Subscriptions', label: translations.subscriptions },
    { value: 'Settings', label: translations.settings },
    { value: 'Security', label: translations.security },
    { value: 'Exports', label: translations.exports },
    { value: 'System', label: translations.System },
];
