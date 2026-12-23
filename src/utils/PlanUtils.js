/**
 * Shared subscription module definitions and helpers across Super Admin screens & PDF invoices.
 */

const SUBSCRIPTION_MODULE_KEYS = [
    "coupon",
    "inventory",
    "finance",
    "hrms",
    "tablereservation",
    "assetmanagement",
    "membership",
    "rewards",
    "giftcards",
    "cashback",
    "aiassistant",
];

/**
 * Returns localized module definitions `{ key, name, label }` in canonical display order.
 */
export const getModuleDefs = (translations = {}) => [
    { key: "coupon", name: translations.Coupon, label: translations.Coupon },
    { key: "inventory", name: translations.inventory, label: translations.inventory },
    { key: "finance", name: translations.finance, label: translations.finance },
    { key: "hrms", name: translations.hrms, label: translations.hrms },
    {
        key: "tablereservation",
        name: translations.tablereservation,
        label: translations.tablereservation,
    },
    {
        key: "assetmanagement",
        name: translations.assetmanagement,
        label: translations.assetmanagement,
    },
    { key: "membership", name: translations.membership, label: translations.membership },
    { key: "rewards", name: translations.rewards, label: translations.rewards },
    { key: "giftcards", name: translations.giftcards, label: translations.giftcards },
    {
        key: "cashback",
        name: translations.cashback,
        label: translations.cashback,
    },
    {
        key: "aiassistant",
        name: translations.aiassistant,
        label: translations.aiassistant,
    },
];

/**
 * Creates a clean module boolean state map with optional overrides.
 */
export const getDefaultModulesState = (overrides = {}) => {
    const base = {};
    for (const key of SUBSCRIPTION_MODULE_KEYS) {
        base[key] = Boolean(overrides[key]);
    }
    return base;
};

/**
 * Normalizes a saved `plan.modules` / `addon.modules` object using schema defaults.
 */
export const normalizeModulesFromRecord = (rawModules = {}, fallbacks = {}) => {
    const state = {};
    for (const key of SUBSCRIPTION_MODULE_KEYS) {
        if (rawModules && rawModules[key] !== undefined && rawModules[key] !== null) {
            state[key] = Boolean(rawModules[key]);
        } else {
            state[key] = Boolean(fallbacks[key]);
        }
    }
    return state;
};

/**
 * Merges effective module flags from a subscription record, its base plan, and any module add-ons.
 */
const getEffectiveModules = (sub) => {
    const merged = {};
    if (sub?.plan?.modules && typeof sub.plan.modules === "object") {
        Object.assign(merged, sub.plan.modules);
    }
    if (sub?.modules && typeof sub.modules === "object") {
        Object.entries(sub.modules).forEach(([k, v]) => {
            if (v) merged[k] = true;
        });
    }
    if (Array.isArray(sub?.addons)) {
        sub.addons.forEach((a) => {
            if (a?.addontype === "module" && a?.modules && typeof a.modules === "object") {
                Object.entries(a.modules).forEach(([k, v]) => {
                    if (v) merged[k] = true;
                });
            }
        });
    }
    return merged;
};

/**
 * Returns enabled module definition entries `{ key, name, label }` for a subscription or plan.
 */
export const getModuleList = (sub, translations = {}) => {
    const effective = getEffectiveModules(sub);
    return getModuleDefs(translations).filter((mod) => Boolean(effective[mod.key]));
};
