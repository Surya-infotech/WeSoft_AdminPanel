import { formatPlanPrice } from "./CurrencyFormatter";

const getMonthTaxes = (row) => (Array.isArray(row.taxes) ? row.taxes : []);

const resolveLineTaxAmount = (tax) => tax.taxAmount ?? tax.taxamount ?? 0;

export const buildTaxColumns = (taxWiseRows, monthlyRows) => {
    const seen = new Map();
    const addTax = (tax) => {
        const taxid = tax.taxid ?? tax.taxId;
        const taxname = tax.taxname ?? tax.taxName ?? "—";
        const key = taxid != null ? `id-${taxid}` : `name-${taxname}`;
        if (!seen.has(key)) seen.set(key, { key, taxid, taxname });
    };
    taxWiseRows.forEach((row) => addTax(row));
    monthlyRows.forEach((month) => getMonthTaxes(month).forEach(addTax));
    return Array.from(seen.values());
};

export const getMonthTaxAmountByColumn = (row, taxColumn) => {
    const tax = getMonthTaxes(row).find((item) => {
        const itemId = item.taxid ?? item.taxId;
        if (taxColumn.taxid != null && itemId != null) return String(itemId) === String(taxColumn.taxid);
        return (item.taxname ?? item.taxName) === taxColumn.taxname;
    });
    return tax ? resolveLineTaxAmount(tax) : null;
};

export const resolveTaxAmount = (row) => row.totalTaxAmount ?? row.totaltaxamount ?? row.taxAmount ?? 0;

export const resolveSubscriptionCount = (row) => row.subscriptionCount ?? row.subscriptioncount ?? row.orderCount ?? row.ordercount ?? 0;

export const resolveMonthLabel = (row, translations) => {
    if (row.monthName) return row.monthName;
    const monthIndex = (row.month ?? 0) - 1;
    const monthKeys = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    if (monthIndex >= 0 && monthIndex < 12) return translations[monthKeys[monthIndex]] || "";
    return "—";
};

export const formatTaxCellValue = (amount, currency) => {
    if (amount == null) return "—";
    return formatPlanPrice(amount, currency);
};

export const buildMonthlyTaxExportRows = (monthlyRows, taxColumns, currency, translations) =>
    monthlyRows.map((row) => [
        resolveMonthLabel(row, translations),
        ...taxColumns.map((col) => formatTaxCellValue(getMonthTaxAmountByColumn(row, col), currency)),
        formatPlanPrice(resolveTaxAmount(row), currency),
        String(resolveSubscriptionCount(row)),
    ]);

export const buildMonthlyTaxExportHeaders = (taxColumns, translations) => [
    translations.month,
    ...taxColumns.map((col) => col.taxname),
    translations.totaltax,
    translations.Subscription,
];