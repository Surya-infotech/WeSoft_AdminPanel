import ArrowDownward from '@mui/icons-material/ArrowDownward';
import ArrowUpward from '@mui/icons-material/ArrowUpward';
import Percent from '@mui/icons-material/Percent';
import ReceiptLong from '@mui/icons-material/ReceiptLong';
import UnfoldMore from '@mui/icons-material/UnfoldMore';
import { Typography } from "@mui/material";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../../Middleware/Auth";
import TableSkeleton from "../../../Pages/Custom/TableSkeleton";
import Pagination from "../../../Pages/Custom/Pagination";
import WarningModal from "../../../Pages/Custom/WarningModal";
import "../../../Scss/Subscription/TaxReport/gettaxreport.scss";
import CheckToken from "../../../utils/CheckToken";
import HandleUnauthorized from "../../../utils/HandleUnauthorized";
import { useLanguage } from "../../../Context/LanguageContext";
import { formatPlanPrice } from "../../../utils/CurrencyFormatter";
import {
    buildTaxColumns,
    formatTaxCellValue,
    getMonthTaxAmountByColumn,
    resolveMonthLabel,
    resolveSubscriptionCount,
    resolveTaxAmount,
} from "../../../utils/taxReportHelpers";

const GetTaxReport = ({ selectedFiscalYear }) => {
    const navigate = useNavigate();
    const { logoutUser } = useAuth();
    const { translations } = useLanguage();
    const adminPanelBackendPath = import.meta.env.VITE_BACKEND_URL;
    const tokenname = import.meta.env.VITE_AdminTOKEN_NAME;
    const token = localStorage.getItem(tokenname);
    const [loading, setLoading] = useState(true);
    const [warningMessage, setWarningMessage] = useState("");
    const [showWarning, setShowWarning] = useState(false);
    const [taxWiseRows, setTaxWiseRows] = useState([]);
    const [monthlyRows, setMonthlyRows] = useState([]);
    const [currency, setCurrency] = useState(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [sortColumn, setSortColumn] = useState(null);
    const [sortDirection, setSortDirection] = useState("asc");

    useEffect(() => {
        if (!CheckToken(token, logoutUser, navigate)) return;

        const fetchTaxReport = async () => {
            if (!selectedFiscalYear) {
                setTaxWiseRows([]);
                setMonthlyRows([]);
                setCurrency(null);
                setLoading(false);
                return;
            }
            try {
                setLoading(true);
                const response = await fetch(`${adminPanelBackendPath}/Report/GetTaxReport/${selectedFiscalYear}`, {
                    method: "GET",
                    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "x-user": "admin" },
                });
                const data = await response.json();
                if (HandleUnauthorized(data, logoutUser, navigate)) return;

                if (response.ok) {
                    setCurrency(data.currencyDetails || data.currency || null);
                    setTaxWiseRows(Array.isArray(data.taxWiseSummary) ? data.taxWiseSummary.map((row) => ({ ...row })) : []);
                    setMonthlyRows(Array.isArray(data.monthlyTaxSummary) ? data.monthlyTaxSummary.map((row) => ({ ...row })) : []);
                } else {
                    const errorMessages = {
                        "Fiscal year not found": translations.fiscalyearnotfound,
                        "Server error": translations.servererror,
                    };
                    setWarningMessage(errorMessages[data.message] || translations.servererror);
                    setShowWarning(true);
                    setTaxWiseRows([]);
                    setMonthlyRows([]);
                }
            } catch {
                setWarningMessage(translations.servererror);
                setShowWarning(true);
                setTaxWiseRows([]);
                setMonthlyRows([]);
            } finally {
                setLoading(false);
            }
        };

        setCurrentPage(1);
        fetchTaxReport();
    }, [selectedFiscalYear, token, logoutUser, navigate, adminPanelBackendPath, translations]);

    const resolveTaxAmountForRow = resolveTaxAmount;
    const resolveSubscriptionCountForRow = resolveSubscriptionCount;
    const taxColumns = buildTaxColumns(taxWiseRows, monthlyRows);

    const totalTaxCollected = useMemo(() => {
        return taxWiseRows.reduce((sum, r) => sum + (Number(resolveTaxAmountForRow(r)) || 0), 0);
    }, [taxWiseRows]);

    const resolveMonthLabelForRow = (row) => resolveMonthLabel(row, translations);

    const sortMonthlyRows = (column) => {
        const direction = sortColumn === column && sortDirection === "asc" ? "desc" : "asc";
        setSortColumn(column);
        setSortDirection(direction);

        const sorted = [...monthlyRows].sort((a, b) => {
            let valA;
            let valB;
            if (column === "month") {
                valA = a.month ?? 0;
                valB = b.month ?? 0;
            } else if (column === "totalTaxAmount") {
                valA = Number(resolveTaxAmountForRow(a));
                valB = Number(resolveTaxAmountForRow(b));
            } else if (column === "subscriptionCount") {
                valA = Number(resolveSubscriptionCountForRow(a));
                valB = Number(resolveSubscriptionCountForRow(b));
            } else if (column.startsWith("tax-")) {
                const taxKey = column.slice(4);
                const taxCol = taxColumns.find((c) => c.key === taxKey);
                valA = taxCol ? Number(getMonthTaxAmountByColumn(a, taxCol) ?? 0) : 0;
                valB = taxCol ? Number(getMonthTaxAmountByColumn(b, taxCol) ?? 0) : 0;
            } else {
                valA = a[column];
                valB = b[column];
            }
            if (valA < valB) return direction === "asc" ? -1 : 1;
            if (valA > valB) return direction === "asc" ? 1 : -1;
            return 0;
        });
        setMonthlyRows(sorted);
    };

    const renderSortIcon = (column) =>
        sortColumn !== column ? <UnfoldMore fontSize="small" /> : sortDirection === "asc" ? <ArrowUpward fontSize="small" /> : <ArrowDownward fontSize="small" />;

    const displayMonthlyRows = monthlyRows;
    const totalRecords = displayMonthlyRows.length;
    const totalPages = Math.ceil(totalRecords / pageSize) || 1;
    const visibleMonthlyRows = displayMonthlyRows.slice((currentPage - 1) * pageSize, currentPage * pageSize);
    const monthlyTableColSpan = 3 + taxColumns.length;

    const formatTaxCell = (amount) => formatTaxCellValue(amount, currency);

    return (
        <>
            {showWarning && <WarningModal message={warningMessage} onClose={() => setShowWarning(false)} />}
            {loading ? (
                <TableSkeleton columns={5} rows={8} />
            ) : (
                <div className="tax-report-content">
                    {taxWiseRows.length > 0 && (
                        <div className="tax-wise-cards-container">
                            <div className="kpi-card revenue">
                                <div className="kpi-info">
                                    <span className="kpi-title">{translations.totaltaxcollected}</span>
                                    <span className="kpi-value">{formatPlanPrice(totalTaxCollected, currency)}</span>
                                </div>
                                <div className="kpi-icon-box">
                                    <ReceiptLong />
                                </div>
                            </div>
                            {taxWiseRows.map((row, index) => (
                                <div
                                    key={`${row.taxname ?? ''}-${row.taxid ?? ''}-${index}`}
                                    className="kpi-card"
                                >
                                    <div className="kpi-info">
                                        <span className="kpi-title">{row.taxname ?? '—'}</span>
                                        <span className="kpi-value">
                                            {formatPlanPrice(resolveTaxAmountForRow(row), currency)}
                                        </span>
                                    </div>
                                    <div className="kpi-icon-box">
                                        <Percent />
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    <Typography variant="h6" className="tax-report-section-title">
                        {translations.monthlytaxsummary}
                    </Typography>
                    <div className="tablediv">
                        <table className="taxreporttable">
                            <thead>
                                <tr>
                                    <th onClick={() => sortMonthlyRows("month")}>
                                        {translations.month} {renderSortIcon("month")}
                                    </th>
                                    {taxColumns.map((col) => (
                                        <th key={col.key} onClick={() => sortMonthlyRows(`tax-${col.key}`)}>
                                            {col.taxname} {renderSortIcon(`tax-${col.key}`)}
                                        </th>
                                    ))}
                                    <th onClick={() => sortMonthlyRows("totalTaxAmount")}>
                                        {translations.totaltax} {renderSortIcon("totalTaxAmount")}
                                    </th>
                                    <th onClick={() => sortMonthlyRows("subscriptionCount")}>
                                        {translations.Subscription} {renderSortIcon("subscriptionCount")}
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {visibleMonthlyRows.length > 0 ? (
                                    visibleMonthlyRows.map((row, index) => (
                                        <tr key={row.month ?? index} className="month-tax-row">
                                            <td className="month-cell">{resolveMonthLabelForRow(row)}</td>
                                            {taxColumns.map((col) => (
                                                <td key={col.key}>{formatTaxCell(getMonthTaxAmountByColumn(row, col))}</td>
                                            ))}
                                            <td className="total-tax-cell">{formatPlanPrice(resolveTaxAmountForRow(row), currency)}</td>
                                            <td>{resolveSubscriptionCountForRow(row)}</td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan={monthlyTableColSpan}>{translations.nodatafound}</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
            {!loading && (
                <Pagination
                    currentPage={currentPage}
                    totalPages={totalPages}
                    onPageChange={(page) => setCurrentPage(page)}
                    pageSizeOptions={[10, 15, 20, 50]}
                    selectedPageSize={pageSize}
                    onPageSizeChange={(size) => {
                        setPageSize(size);
                        setCurrentPage(1);
                    }}
                    totalRecords={totalRecords}
                />
            )}
        </>
    );
};

export default GetTaxReport;