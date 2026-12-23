import ArrowDownward from '@mui/icons-material/ArrowDownward';
import ArrowUpward from '@mui/icons-material/ArrowUpward';
import CardGiftcard from '@mui/icons-material/CardGiftcard';
import CheckCircleOutline from '@mui/icons-material/CheckCircleOutline';
import CreditCard from '@mui/icons-material/CreditCard';
import Download from '@mui/icons-material/Download';
import HourglassEmpty from '@mui/icons-material/HourglassEmpty';
import UnfoldMore from '@mui/icons-material/UnfoldMore';
import Visibility from '@mui/icons-material/Visibility';
import { CircularProgress, IconButton, Tooltip } from '@mui/material';
import { useEffect, useMemo, useState, useCallback } from 'react';
import { useNavigate } from "react-router-dom";
import { useAuth } from '../../../Middleware/Auth';
import TableSkeleton from '../../../Pages/Custom/TableSkeleton';
import Pagination from '../../../Pages/Custom/Pagination';
import WarningModal from '../../../Pages/Custom/WarningModal';
import "../../../Scss/Subscription/SubscriptionHistory/getsubscriptionhistory.scss";
import CheckToken from '../../../utils/CheckToken';
import HandleUnauthorized from '../../../utils/HandleUnauthorized';
import { useLanguage } from '../../../Context/LanguageContext';
import { formatPlanPrice } from '../../../utils/CurrencyFormatter';
import { getDurationText } from '../../../utils/DurationFormatter';
import { downloadSubscriptionInvoicePdf } from '../../../utils/downloadSubscriptionInvoice';
import { fetchInvoiceSettings } from '../../../utils/invoiceSettingUtils';
import useDebounce from '../../../hooks/useDebounce';
import profilePlaceholder from '../../../assets/profile-placeholder.png';

const GetSubscriptionHistory = ({
    searchValue,
    selectedFiscalYear,
    filterType = 'all',
    setFilterType,
}) => {
    const navigate = useNavigate();
    const { logoutUser } = useAuth();
    const { translations } = useLanguage();
    const adminPanelBackendPath = import.meta.env.VITE_BACKEND_URL;
    const tokenname = import.meta.env.VITE_AdminTOKEN_NAME;
    const [loading, setLoading] = useState(true);
    const [warningMessage, setWarningMessage] = useState("");
    const [showWarning, setShowWarning] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [totalRecords, setTotalRecords] = useState(0);
    const [totalPages, setTotalPages] = useState(1);
    const [serverKpis, setServerKpis] = useState(null);
    const token = localStorage.getItem(tokenname);
    const [sortColumn, setSortColumn] = useState("createdAt");
    const [sortDirection, setSortDirection] = useState("desc");
    const [subscriptionHistory, setSubscriptionHistory] = useState([]);
    const [currency, setCurrency] = useState(null);
    const [downloadingId, setDownloadingId] = useState(null);

    const debouncedSearch = useDebounce(searchValue, 350);

    // Reset page to 1 whenever any filter or fiscal year changes
    useEffect(() => {
        setCurrentPage(1);
    }, [selectedFiscalYear, debouncedSearch, filterType, pageSize]);

    const fetchSubscriptionHistory = useCallback(async () => {
        if (!CheckToken(token, logoutUser, navigate)) return;

        if (!selectedFiscalYear) {
            setLoading(false);
            setSubscriptionHistory([]);
            setTotalRecords(0);
            setTotalPages(1);
            return;
        }

        try {
            setLoading(true);
            const queryParams = new URLSearchParams();
            queryParams.set("page", currentPage);
            queryParams.set("limit", pageSize);
            if (sortColumn) queryParams.set("sortBy", sortColumn);
            if (sortDirection) queryParams.set("order", sortDirection);
            if (debouncedSearch?.trim()) queryParams.set("search", debouncedSearch.trim());
            if (filterType && filterType !== 'all') queryParams.set("filterType", filterType);

            const response = await fetch(`${adminPanelBackendPath}/Subscription/GetAllSubscriptionHistory/${selectedFiscalYear}?${queryParams.toString()}`, {
                method: "GET",
                headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "x-user": "admin" },
            });
            const data = await response.json();
            if (HandleUnauthorized(data, logoutUser, navigate)) return;

            if (response.ok) {
                const list = Array.isArray(data.subscriptionHistory) ? data.subscriptionHistory : (Array.isArray(data) ? data : []);
                setSubscriptionHistory(list);
                setCurrency(data.currency || null);
                if (data.kpiCounts) {
                    setServerKpis(data.kpiCounts);
                }
                if (typeof data.totalRecords === 'number') {
                    setTotalRecords(data.totalRecords);
                    setTotalPages(data.totalPages || 1);
                } else {
                    setTotalRecords(list.length);
                    setTotalPages(Math.ceil(list.length / pageSize) || 1);
                }
            } else {
                const errorMessages = {
                    "Fiscal year not found": translations.fiscalyearnotfound,
                    "Server error": translations.servererror,
                };
                setWarningMessage(errorMessages[data.message] || translations.servererror);
                setShowWarning(true);
            }
        } catch {
            setWarningMessage(translations.servererror);
            setShowWarning(true);
        } finally {
            setLoading(false);
        }
    }, [selectedFiscalYear, currentPage, pageSize, sortColumn, sortDirection, debouncedSearch, filterType, token, navigate, logoutUser, adminPanelBackendPath, translations]);

    useEffect(() => {
        fetchSubscriptionHistory();
    }, [fetchSubscriptionHistory]);

    const isFreePlan = (history) => {
        const type = (history?.plantype || "").toLowerCase();
        return type === "free" || type === "limited";
    };

    const isPaidPlan = (history) => {
        return !isFreePlan(history);
    };

    const getDaysRemaining = (history) => {
        if (typeof history?.daysRemaining === "number") return history.daysRemaining;
        if (!history?.expiredAt) return null;
        const expiry = new Date(history.expiredAt).getTime();
        const now = Date.now();
        return Math.ceil((expiry - now) / (1000 * 60 * 60 * 24));
    };

    const isExpiringSoon = (history) => {
        if (history?.isExpiringSoon === true) return true;
        if (String(history?.status || "").toLowerCase() !== "active") return false;
        const days = getDaysRemaining(history);
        return days !== null && days > 0 && days <= 7;
    };

    const kpiCounts = useMemo(() => {
        if (serverKpis) return serverKpis;
        let totalActive = 0;
        let totalPaid = 0;
        let totalFree = 0;
        let totalExpiringSoon = 0;

        subscriptionHistory.forEach((item) => {
            const isActive = item.status?.toLowerCase() === 'active';
            if (isActive) totalActive += 1;
            if (isPaidPlan(item)) totalPaid += 1;
            if (isFreePlan(item) && isActive) totalFree += 1;
            if (isExpiringSoon(item)) totalExpiringSoon += 1;
        });

        return { totalActive, totalPaid, totalFree, totalExpiringSoon };
    }, [serverKpis, subscriptionHistory]);

    const handleFilterSelect = (type) => {
        if (setFilterType) {
            setFilterType(type);
        }
    };

    const renderSortIcon = (column) => {
        if (sortColumn !== column) return <UnfoldMore fontSize="small" />;
        return sortDirection === "asc" ? (
            <ArrowUpward fontSize="small" />
        ) : (
            <ArrowDownward fontSize="small" />
        );
    };

    const sortSubscriptionHistory = (column) => {
        const direction = sortColumn === column && sortDirection === "asc" ? "desc" : "asc";
        setSortColumn(column);
        setSortDirection(direction);
        setCurrentPage(1);
    };

    const getStatusText = (status) => {
        const statusMap = {
            "active": translations.active,
            "expired": translations.expired,
            "cancelled": translations.cancelled
        };
        return statusMap[status] || status;
    };

    const visibleHistory = Array.isArray(subscriptionHistory) ? subscriptionHistory : [];

    const handleWarningClose = () => setShowWarning(false);

    const handleViewSubscription = (history) => {
        const subscriptionId = history._id;
        if (subscriptionId) {
            navigate(`/Reports/SubscriptionDetail/${subscriptionId}`);
        } else {
            setWarningMessage(translations.subscriptionnotfound);
            setShowWarning(true);
        }
    };

    const handleDownloadInvoice = async (history) => {
        const subscriptionId = history._id;
        if (!subscriptionId) {
            setWarningMessage(translations.subscriptionnotfound);
            setShowWarning(true);
            return;
        }
        if (!CheckToken(token, logoutUser, navigate)) return;

        setDownloadingId(subscriptionId);
        try {
            const response = await fetch(
                `${adminPanelBackendPath}/Subscription/GetSubscriptionHistoryDetails/${subscriptionId}`,
                {
                    method: 'GET',
                    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'x-user': 'admin' },
                }
            );
            const result = await response.json();
            if (HandleUnauthorized(result, logoutUser, navigate)) return;

            if (response.ok) {
                const subscriptionData = result.subscriptionHistoryDetails;
                if (!subscriptionData) {
                    setWarningMessage(translations.nodatafound);
                    setShowWarning(true);
                    return;
                }
                const invoiceSettings = await fetchInvoiceSettings(adminPanelBackendPath);
                await downloadSubscriptionInvoicePdf({
                    subscription: subscriptionData,
                    currency: result.currency || currency,
                    translations,
                    adminPanelBackendPath,
                    invoiceSettings,
                });
            } else {
                const errorMessages = {
                    'Owner not found': translations.ownernotfound,
                    'Subscription not found': translations.subscriptionnotfound,
                    'Server error': translations.servererror,
                };
                setWarningMessage(errorMessages[result.message] || translations.servererror);
                setShowWarning(true);
            }
        } catch {
            setWarningMessage(translations.servererror);
            setShowWarning(true);
        } finally {
            setDownloadingId(null);
        }
    };

    return (<>
        {showWarning && <WarningModal message={warningMessage} onClose={handleWarningClose} />}
        {loading ? (
            <TableSkeleton columns={8} rows={8} hasAvatar />
        ) : (
            <>
                <div className="subscription-kpi-grid">
                    <div
                        className={`kpi-card positive ${filterType === 'all' ? 'active-kpi' : ''}`}
                        onClick={() => handleFilterSelect('all')}
                        role="button"
                        tabIndex={0}
                    >
                        <div className="kpi-info">
                            <span className="kpi-title">{translations.totalactive}</span>
                            <span className="kpi-value">{kpiCounts.totalActive}</span>
                        </div>
                        <div className="kpi-icon-box positive">
                            <CheckCircleOutline />
                        </div>
                    </div>

                    <div
                        className={`kpi-card primary ${filterType === 'paid' ? 'active-kpi' : ''}`}
                        onClick={() => handleFilterSelect('paid')}
                        role="button"
                        tabIndex={0}
                    >
                        <div className="kpi-info">
                            <span className="kpi-title">{translations.paidplans}</span>
                            <span className="kpi-value">{kpiCounts.totalPaid}</span>
                        </div>
                        <div className="kpi-icon-box primary">
                            <CreditCard />
                        </div>
                    </div>

                    <div
                        className={`kpi-card highlight ${filterType === 'free' ? 'active-kpi' : ''}`}
                        onClick={() => handleFilterSelect('free')}
                        role="button"
                        tabIndex={0}
                    >
                        <div className="kpi-info">
                            <span className="kpi-title">{translations.activefreeplans}</span>
                            <span className="kpi-value">{kpiCounts.totalFree}</span>
                        </div>
                        <div className="kpi-icon-box highlight">
                            <CardGiftcard />
                        </div>
                    </div>

                    <div
                        className={`kpi-card warning ${filterType === 'expiring' ? 'active-kpi' : ''}`}
                        onClick={() => handleFilterSelect('expiring')}
                        role="button"
                        tabIndex={0}
                    >
                        <div className="kpi-info">
                            <span className="kpi-title">{translations.expiringsoon}</span>
                            <span className="kpi-value">{kpiCounts.totalExpiringSoon}</span>
                        </div>
                        <div className="kpi-icon-box warning">
                            <HourglassEmpty />
                        </div>
                    </div>
                </div>

                <div className="tablediv">
                    <table className="subscriptionhistorytable">
                        <thead>
                            <tr>
                                <th onClick={() => sortSubscriptionHistory("ownername")}>
                                    {translations.Owner} {renderSortIcon("ownername")}
                                </th>
                                <th onClick={() => sortSubscriptionHistory("planname")}>
                                    {translations.Plan} {renderSortIcon("planname")}
                                </th>
                                <th>{translations.duration}</th>
                                <th>{translations.startdate}</th>
                                <th>{translations.enddate}</th>
                                <th>{translations.totalamount}</th>
                                <th onClick={() => sortSubscriptionHistory("status")}>
                                    {translations.status} {renderSortIcon("status")}
                                </th>
                                <th>{translations.action}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {visibleHistory.length > 0 ? (
                                visibleHistory.map((history) => {
                                    const totalAmount = history.totalamount ?? 0;
                                    const expiring = isExpiringSoon(history);
                                    const daysRemaining = getDaysRemaining(history);
                                    const daysText = daysRemaining === 1 ? translations.dayleft : translations.daysleft;

                                    return (
                                        <tr key={history._id}>
                                            <td className="owner-cell">
                                                <div className="container owner-container">
                                                    <img
                                                        className="owner-image"
                                                        src={history.ownerimage || profilePlaceholder}
                                                        alt={history.ownername || ""}
                                                    />
                                                    <div className="owner-details">
                                                        <span className="owner-name">{history.ownername || "—"}</span>
                                                        <span className="owner-email">{history.owneremail}</span>
                                                    </div>
                                                </div>
                                            </td>
                                            <td>
                                                <div className="plan-cell-content">
                                                    <span className="plan-name">{history.planname}</span>
                                                    <span className={`plan-type-pill ${isFreePlan(history) ? 'free' : 'paid'}`}>
                                                        {isFreePlan(history) ? translations.Free : translations.Paid}
                                                    </span>
                                                </div>
                                            </td>
                                            <td>{history.durationvalue} {getDurationText(history.durationvalue, history.duration, translations)}</td>
                                            <td>{history.purchasedAtFormatted}</td>
                                            <td>{history.expiredAtFormatted}</td>
                                            <td>{formatPlanPrice(totalAmount, currency)}</td>
                                            <td>
                                                {expiring ? (
                                                    <Tooltip
                                                        title={`${translations.expiresin} ${daysRemaining} ${daysText}`}
                                                        arrow
                                                    >
                                                        <span className="status-badge status-expiring-soon">
                                                            {translations.expiringsoon}
                                                        </span>
                                                    </Tooltip>
                                                ) : (
                                                    <span className={`status-badge ${history.status?.toLowerCase() === 'active' ? 'status-active' :
                                                        history.status?.toLowerCase() === 'expired' ? 'status-expired' :
                                                            history.status?.toLowerCase() === 'cancelled' ? 'status-cancelled' : 'status-default'
                                                        }`}>
                                                        {getStatusText(history.status)}
                                                    </span>
                                                )}
                                            </td>
                                            <td>
                                                <div className="action-buttons">
                                                    <Tooltip title={translations.View}>
                                                        <IconButton
                                                            size="small"
                                                            onClick={() => handleViewSubscription(history)}
                                                            className="action-icon view-icon"
                                                            aria-label={translations.View}
                                                        >
                                                            <Visibility fontSize="small" />
                                                        </IconButton>
                                                    </Tooltip>
                                                    {!isFreePlan(history) && (
                                                        <Tooltip title={translations.downloadinvoice}>
                                                            <span>
                                                                <IconButton
                                                                    size="small"
                                                                    onClick={() => handleDownloadInvoice(history)}
                                                                    className="action-icon download-icon"
                                                                    aria-label={translations.downloadinvoice}
                                                                    disabled={downloadingId === history._id}
                                                                >
                                                                    {downloadingId === history._id ? (
                                                                        <CircularProgress size={18} color="inherit" />
                                                                    ) : (
                                                                        <Download fontSize="small" />
                                                                    )}
                                                                </IconButton>
                                                            </span>
                                                        </Tooltip>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            ) : (
                                <tr>
                                    <td colSpan="8">{translations.nodatafound}</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </>
        )}
        <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={(page) => setCurrentPage(page)}
            pageSizeOptions={[10, 15, 20, 50]}
            selectedPageSize={pageSize}
            onPageSizeChange={(size) => setPageSize(size)}
            totalRecords={totalRecords}
        />
    </>);
};

export default GetSubscriptionHistory;