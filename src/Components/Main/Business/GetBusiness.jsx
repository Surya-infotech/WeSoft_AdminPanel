import ArrowDownward from '@mui/icons-material/ArrowDownward';
import ArrowUpward from '@mui/icons-material/ArrowUpward';
import UnfoldMore from '@mui/icons-material/UnfoldMore';
import LanguageIcon from '@mui/icons-material/Language';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import SecurityIcon from '@mui/icons-material/Security';
import Tooltip from '@mui/material/Tooltip';
import IconButton from '@mui/material/IconButton';
import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from "react-router-dom";
import { useAuth } from '../../../Middleware/Auth';
import AlertMessage from '../../../Pages/Custom/AlertMessage';
import TableSkeleton from '../../../Pages/Custom/TableSkeleton';
import Pagination from '../../../Pages/Custom/Pagination';
import WarningModal from '../../../Pages/Custom/WarningModal';
import CheckToken from '../../../utils/CheckToken';
import HandleUnauthorized from '../../../utils/HandleUnauthorized';
import { getLifecycleStageLabel } from '../../../utils/lifecycleStageHelpers';
import { useLanguage } from '../../../Context/LanguageContext';
import useDebounce from '../../../hooks/useDebounce';
import "../../../Scss/Main/Business/GetBusiness.scss";
import profilePlaceholder from '../../../assets/profile-placeholder.png';

const getStageBadgeClass = (stage) => {
    switch ((stage || '').toLowerCase()) {
        case 'active': return 'badge-stage-emerald';
        case 'trial': return 'badge-stage-blue';
        case 'grace period': return 'badge-stage-amber';
        case 'suspended': return 'badge-stage-rose';
        case 'cancelled': return 'badge-stage-gray';
        case 'archived': return 'badge-stage-slate';
        default: return 'badge-stage-emerald';
    }
};

const GetBusiness = ({ searchValue, statusFilter = "all" }) => {
    const navigate = useNavigate();
    const { logoutUser } = useAuth();
    const { translations } = useLanguage();
    const adminPanelBackendPath = import.meta.env.VITE_BACKEND_URL;
    const tokenname = import.meta.env.VITE_AdminTOKEN_NAME;
    const websiteDomain = (import.meta.env.VITE_WEBSITE_DOMAIN || "").replace(/^\.+/, "");

    const getWebsiteUrl = (subdomain) => {
        if (!subdomain || !websiteDomain) return "";
        return `https://${subdomain}.${websiteDomain}`;
    };

    const [loading, setLoading] = useState(true);
    const [warningMessage, setWarningMessage] = useState("");
    const [showWarning, setShowWarning] = useState(false);
    const [successMessage, setSuccessMessage] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [totalRecords, setTotalRecords] = useState(0);
    const [totalPages, setTotalPages] = useState(1);
    const token = localStorage.getItem(tokenname);
    const [sortColumn, setSortColumn] = useState("businessname");
    const [sortDirection, setSortDirection] = useState("asc");
    const [businesses, setBusinesses] = useState([]);

    const debouncedSearch = useDebounce(searchValue, 350);

    // Reset pagination to page 1 whenever search, status filter, or page size changes
    useEffect(() => {
        setCurrentPage(1);
    }, [debouncedSearch, statusFilter, pageSize]);

    const fetchBusinesses = useCallback(async () => {
        if (!CheckToken(token, logoutUser, navigate)) return;
        try {
            setLoading(true);
            const queryParams = new URLSearchParams();
            queryParams.set("page", currentPage);
            queryParams.set("limit", pageSize);
            if (sortColumn) queryParams.set("sortBy", sortColumn);
            if (sortDirection) queryParams.set("order", sortDirection);
            if (debouncedSearch?.trim()) queryParams.set("search", debouncedSearch.trim());
            if (statusFilter && statusFilter !== "all") queryParams.set("status", statusFilter);

            const response = await fetch(`${adminPanelBackendPath}/Main/GetAllBusinesses?${queryParams.toString()}`, {
                method: "GET",
                headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "x-user": "admin" },
            });
            const data = await response.json();
            if (HandleUnauthorized(data, logoutUser, navigate)) return;

            if (data && typeof data.totalRecords === "number") {
                setBusinesses(Array.isArray(data.data) ? data.data : []);
                setTotalRecords(data.totalRecords);
                setTotalPages(data.totalPages || 1);
            } else if (Array.isArray(data)) {
                setBusinesses(data);
                setTotalRecords(data.length);
                setTotalPages(Math.ceil(data.length / pageSize) || 1);
            } else {
                setBusinesses([]);
                setTotalRecords(0);
                setTotalPages(1);
            }
        } catch {
            setWarningMessage(translations.servererror);
            setShowWarning(true);
        } finally {
            setLoading(false);
        }
    }, [token, logoutUser, navigate, adminPanelBackendPath, currentPage, pageSize, sortColumn, sortDirection, debouncedSearch, statusFilter, translations]);

    useEffect(() => {
        fetchBusinesses();
    }, [fetchBusinesses]);

    const renderSortIcon = (column) => {
        if (sortColumn !== column) return <UnfoldMore fontSize="small" />;
        return sortDirection === "asc" ? <ArrowUpward fontSize="small" /> : <ArrowDownward fontSize="small" />;
    };

    const sortBusinesses = (column) => {
        const direction = sortColumn === column && sortDirection === "asc" ? "desc" : "asc";
        setSortColumn(column);
        setSortDirection(direction);
        setCurrentPage(1);
    };

    const visibleBusinesses = Array.isArray(businesses) ? businesses : [];

    const handleWarningClose = () => setShowWarning(false);
    const handleCloseAlert = () => setSuccessMessage("");

    return (<>
        {showWarning && <WarningModal message={warningMessage} onClose={handleWarningClose} />}
        {loading ? (
            <TableSkeleton columns={6} rows={8} />
        ) : (
            <div className="tablediv">
                <table className="businesstable">
                    <thead>
                        <tr>
                            <th onClick={() => sortBusinesses("businessname")}>
                                {translations.Business} {renderSortIcon("businessname")}
                            </th>
                            <th onClick={() => sortBusinesses("ownername")}>
                                {translations.Owner} {renderSortIcon("ownername")}
                            </th>
                            <th onClick={() => sortBusinesses("subdomain")}>
                                {translations.website} {renderSortIcon("subdomain")}
                            </th>
                            <th onClick={() => sortBusinesses("lifecycleStage")}>
                                {translations.lifecycleStage} {renderSortIcon("lifecycleStage")}
                            </th>
                            <th>
                                {translations.onboarding}
                            </th>
                            <th style={{ width: '80px', textAlign: 'center' }}>
                                {translations.action}
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {visibleBusinesses.length > 0 ? (
                            visibleBusinesses.map((business) => {
                                const websiteUrl = getWebsiteUrl(business.subdomain);
                                const ownerDisplayName = business.ownername || `${business.ownerfirstname || ""} ${business.ownerlastname || ""}`.trim() || "—";
                                const websiteDisplayText = business.subdomain && websiteDomain
                                    ? `${business.subdomain}.${websiteDomain}`
                                    : business.subdomain || websiteUrl;
                                const stage = business.lifecycleStage || (business.status ? "Active" : "Suspended");
                                const score = business.onboardingScore !== undefined ? business.onboardingScore : (business.status ? 100 : 50);

                                return (
                                    <tr key={business._id || business.businessid}>
                                        <td className="business-cell">
                                            <div
                                                className="container business-container"
                                                onClick={() => navigate(`/Home/BusinessDetail/${business._id || business.businessid}`)}
                                                style={{ cursor: 'pointer' }}
                                                title={translations.viewrestaurantprofile}
                                            >
                                                <img
                                                    className="business-image"
                                                    src={business.imageUrl || profilePlaceholder}
                                                    alt={business.businessname || ""}
                                                />
                                                <div className="business-details">
                                                    <span className="business-name">{business.businessname || "—"}</span>
                                                    {business.email && (
                                                        <span className="business-email">{business.email}</span>
                                                    )}
                                                </div>
                                            </div>
                                        </td>
                                        <td>{ownerDisplayName}</td>
                                        <td>
                                            {websiteUrl ? (
                                                <div className="website-ssl-cell">
                                                    <Tooltip title={`${websiteUrl} (${translations.tlsactive})`} arrow placement="top">
                                                        <a
                                                            href={websiteUrl}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="business-website-link"
                                                            onClick={(e) => e.stopPropagation()}
                                                        >
                                                            <LanguageIcon className="website-icon" />
                                                            <span className="website-text">{websiteDisplayText}</span>
                                                            <OpenInNewIcon className="open-icon" />
                                                        </a>
                                                    </Tooltip>
                                                    <Tooltip title={translations.sslcertificatevalid} arrow placement="top">
                                                        <span className="ssl-secure-badge">
                                                            <SecurityIcon fontSize="inherit" />
                                                            <span>{translations.ssl}</span>
                                                        </span>
                                                    </Tooltip>
                                                </div>
                                            ) : (
                                                <span className="no-website-text">—</span>
                                            )}
                                        </td>
                                        <td>
                                            <span className={`lifecycle-stage-pill ${getStageBadgeClass(stage)}`}>
                                                {getLifecycleStageLabel(stage, translations)}
                                            </span>
                                        </td>
                                        <td>
                                            <div className="onboarding-table-cell">
                                                <div className="mini-progress-bar-track">
                                                    <div
                                                        className="mini-progress-bar-fill"
                                                        style={{ width: `${score}%` }}
                                                    />
                                                </div>
                                                <span className="mini-score-text">{score}%</span>
                                            </div>
                                        </td>
                                        <td style={{ textAlign: 'center' }}>
                                            <Tooltip title={translations.viewrestaurantprofile} arrow>
                                                <IconButton
                                                    size="small"
                                                    className="btn-view-360"
                                                    onClick={() => navigate(`/Home/BusinessDetail/${business._id || business.businessid}`)}
                                                    aria-label={translations.viewrestaurantprofile}
                                                >
                                                    <VisibilityOutlinedIcon fontSize="small" />
                                                </IconButton>
                                            </Tooltip>
                                        </td>
                                    </tr>
                                );
                            })
                        ) : (
                            <tr>
                                <td colSpan="6">{translations.nodatafound}</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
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

        {successMessage && <AlertMessage message={successMessage} onClose={handleCloseAlert} />}
    </>);
};

export default GetBusiness;