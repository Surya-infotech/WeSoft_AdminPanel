/**
 * Returns the localized restaurant lifecycle stage definitions.
 * @param {Object} translations - Translation dictionary from LanguageContext
 * @returns {Array<{value: string, label: string, desc: string, color: string}>}
 */
export const getLifecycleStages = (translations = {}) => [
    { value: 'Active', label: translations.active, desc: translations.lifecycledescactive, color: 'emerald' },
    { value: 'Trial', label: translations.trial, desc: translations.lifecycledesctrial, color: 'blue' },
    { value: 'Grace Period', label: translations.graceperiod, desc: translations.lifecycledescgraceperiod, color: 'amber' },
    { value: 'Suspended', label: translations.suspended, desc: translations.lifecycledescsuspended, color: 'rose' },
    { value: 'Cancelled', label: translations.cancelled, desc: translations.lifecycledesccancelled, color: 'gray' },
    { value: 'Archived', label: translations.archived, desc: translations.lifecycledescarchived, color: 'slate' },
];

/**
 * Resolves a lifecycle stage enum value to its localized label.
 * @param {string} stage - Lifecycle stage value
 * @param {Object} translations - Translation dictionary from LanguageContext
 * @returns {string}
 */
export const getLifecycleStageLabel = (stage, translations = {}) => {
    const key = String(stage || '').trim().toLowerCase();
    const map = {
        active: translations.active,
        trial: translations.trial,
        'grace period': translations.graceperiod,
        suspended: translations.suspended,
        cancelled: translations.cancelled,
        archived: translations.archived,
    };
    return map[key] || stage || '';
};
