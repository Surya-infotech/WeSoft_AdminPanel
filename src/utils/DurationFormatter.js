/**
 * Gets the appropriate singular/plural duration text based on the value
 * @param {number|string} value - The duration value
 * @param {string} type - The duration type (day, week, month, year)
 * @param {Object} translations - Translation object containing duration type translations
 * @returns {string} Formatted duration text (singular or plural)
 */
export const getDurationText = (value, type, translations = {}) => {
    const numValue = parseInt(value) || 0;
    const isPlural = numValue > 1;

    const typeMap = {
        "day": {
            singular: translations.day,
            plural: translations.days
        },
        "week": {
            singular: translations.week,
            plural: translations.weeks
        },
        "month": {
            singular: translations.month,
            plural: translations.months
        },
        "year": {
            singular: translations.year,
            plural: translations.years
        }
    };

    const durationType = typeMap[type];
    if (durationType) {
        return isPlural ? durationType.plural : durationType.singular;
    }

    return type || "";
};

/**
 * Formats a complete duration string with value and type
 * @param {number|string} value - The duration value
 * @param {string} type - The duration type (day, week, month, year)
 * @param {Object} translations - Translation object containing duration type translations
 * @returns {string} Complete formatted duration string (e.g., "1 month", "2 months")
 */
export const formatDuration = (value, type, translations = {}) => {
    const durationText = getDurationText(value, type, translations);
    return `${value} ${durationText}`;
};
