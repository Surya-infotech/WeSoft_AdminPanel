import * as XLSX from 'xlsx';

/**
 * Clean and sanitize file base name.
 * @param {string} name
 * @returns {string}
 */
const sanitizeFileName = (name) => {
    if (!name) return 'Export';
    return String(name)
        .trim()
        .replace(/[/\\?%*:|"<>]/g, '')
        .replace(/\s+/g, '_');
};

/**
 * Centralized table data exporter supporting CSV and Excel (.xlsx).
 *
 * @param {Object} options
 * @param {'csv' | 'excel' | 'xlsx'} [options.format='csv'] - Export format
 * @param {string} [options.title='Export'] - Title of the report / sheet name
 * @param {string[]} options.headers - Array of column header strings
 * @param {(string | number | boolean)[][]} options.rows - 2D array of data rows
 * @param {string} [options.filename] - Custom file name (without extension)
 */
export const exportTableData = ({
    format = 'csv',
    title = 'Export',
    headers = [],
    rows = [],
    filename
}) => {
    const baseName = sanitizeFileName(filename || title);
    const dateStr = new Date().toISOString().slice(0, 10);
    const fullFilename = `${baseName}_${dateStr}`;

    const normalizedFormat = String(format || '').toLowerCase();

    if (normalizedFormat === 'excel' || normalizedFormat === 'xlsx') {
        // Build 2D array: [headers, ...rows]
        const aoaData = [
            headers,
            ...rows.map((row) =>
                row.map((cell) => {
                    if (cell === null || cell === undefined) return '';
                    return cell;
                })
            )
        ];

        const worksheet = XLSX.utils.aoa_to_sheet(aoaData);
        const workbook = XLSX.utils.book_new();
        const sheetName = String(title || 'Sheet1').slice(0, 31).replace(/[:\\/?*[\]]/g, '');
        XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);

        // Auto-fit column widths
        if (headers.length > 0) {
            worksheet['!cols'] = headers.map((header, colIndex) => {
                const maxContentLen = Math.max(
                    String(header || '').length,
                    ...rows.map((r) => String(r[colIndex] ?? '').length)
                );
                return { wch: Math.min(Math.max(maxContentLen + 3, 12), 50) };
            });
        }

        XLSX.writeFile(workbook, `${fullFilename}.xlsx`);
    } else {
        // CSV Export with UTF-8 BOM
        const escapeCsvCell = (cell) => {
            if (cell === null || cell === undefined) return '""';
            const str = String(cell);
            return `"${str.replace(/"/g, '""')}"`;
        };

        const csvHeaders = headers.map(escapeCsvCell).join(',');
        const csvRows = rows.map((row) => row.map(escapeCsvCell).join(','));
        const csvContent = '\uFEFF' + [csvHeaders, ...csvRows].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `${fullFilename}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }

    // Automatically record export event to audit trail
    try {
        const adminPanelBackendPath = import.meta.env.VITE_BACKEND_URL;
        const tokenname = import.meta.env.VITE_AdminTOKEN_NAME;
        const token = localStorage.getItem(tokenname);
        if (token && adminPanelBackendPath) {
            fetch(`${adminPanelBackendPath}/System/RecordAuditLog`, {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json',
                    'x-user': 'admin'
                },
                body: JSON.stringify({
                    action: 'Data Exported',
                    category: 'Exports',
                    description: `Exported ${rows.length} records from "${title}" in ${normalizedFormat.toUpperCase()} format`,
                    targetResource: {
                        resourceType: 'Export',
                        resourceName: title,
                    },
                    metadata: {
                        format: normalizedFormat,
                        recordCount: rows.length,
                        fileName: `${fullFilename}.${normalizedFormat === 'excel' || normalizedFormat === 'xlsx' ? 'xlsx' : 'csv'}`,
                    },
                })
            }).catch(() => {});
        }
    } catch {
        // Silently ignore audit log dispatch failures to prevent export interruption
    }
};
