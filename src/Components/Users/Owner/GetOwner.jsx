import ArrowDownward from '@mui/icons-material/ArrowDownward';
import ArrowUpward from '@mui/icons-material/ArrowUpward';
import UnfoldMore from '@mui/icons-material/UnfoldMore';
import Launch from '@mui/icons-material/Launch';
import CircularProgress from '@mui/material/CircularProgress';
import Tooltip from '@mui/material/Tooltip';
import CustomSwitch from '../../../Pages/Custom/CustomSwitch';
import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from "react-router-dom";
import { useAuth } from '../../../Middleware/Auth';
import AlertMessage from '../../../Pages/Custom/AlertMessage';
import TableSkeleton from '../../../Pages/Custom/TableSkeleton';
import Pagination from '../../../Pages/Custom/Pagination';
import WarningModal from '../../../Pages/Custom/WarningModal';
import CheckToken from '../../../utils/CheckToken';
import HandleUnauthorized from '../../../utils/HandleUnauthorized';
import { useLanguage } from '../../../Context/LanguageContext';
import useDebounce from '../../../hooks/useDebounce';
import "../../../Scss/Users/Owner/getowner.scss";
import profilePlaceholder from '../../../assets/profile-placeholder.png';

const GetOwner = ({ searchValue, statusFilter = "all" }) => {
    const navigate = useNavigate();
    const { logoutUser } = useAuth();
    const { translations } = useLanguage();
    const adminPanelBackendPath = import.meta.env.VITE_BACKEND_URL;
    const tokenname = import.meta.env.VITE_AdminTOKEN_NAME;
    const [loading, setLoading] = useState(true);
    const [warningMessage, setWarningMessage] = useState("");
    const [showWarning, setShowWarning] = useState(false);
    const [successMessage, setSuccessMessage] = useState("");
    const [impersonatingId, setImpersonatingId] = useState(null);
    const [confirmImpersonateOwner, setConfirmImpersonateOwner] = useState(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [totalRecords, setTotalRecords] = useState(0);
    const [totalPages, setTotalPages] = useState(1);
    const token = localStorage.getItem(tokenname);
    const [sortColumn, setSortColumn] = useState("updatedAt");
    const [sortDirection, setSortDirection] = useState("desc");
    const [owners, setOwners] = useState([]);

    const debouncedSearch = useDebounce(searchValue, 350);

    // Reset pagination to page 1 whenever search, status filter, or page size changes
    useEffect(() => {
        setCurrentPage(1);
    }, [debouncedSearch, statusFilter, pageSize]);

    const fetchOwners = useCallback(async () => {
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

            const response = await fetch(`${adminPanelBackendPath}/Users/GetOwners?${queryParams.toString()}`, {
                method: "GET",
                headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "x-user": "admin" },
            });
            const data = await response.json();
            if (HandleUnauthorized(data, logoutUser, navigate)) return;

            if (data && typeof data.totalRecords === "number") {
                setOwners(Array.isArray(data.data) ? data.data : []);
                setTotalRecords(data.totalRecords);
                setTotalPages(data.totalPages || 1);
            } else if (Array.isArray(data)) {
                setOwners(data);
                setTotalRecords(data.length);
                setTotalPages(Math.ceil(data.length / pageSize) || 1);
            } else {
                setOwners([]);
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
        fetchOwners();
    }, [fetchOwners]);

    const renderSortIcon = (column) => {
        if (sortColumn !== column) return <UnfoldMore fontSize="small" />;
        return sortDirection === "asc" ? <ArrowUpward fontSize="small" /> : <ArrowDownward fontSize="small" />;
    };

    const sortOwners = (column) => {
        const direction = sortColumn === column && sortDirection === "asc" ? "desc" : "asc";
        setSortColumn(column);
        setSortDirection(direction);
        setCurrentPage(1);
    };

    const visibleOwners = Array.isArray(owners) ? owners : [];

    const handleStatusChange = async (owner) => {
        if (!CheckToken(token, logoutUser, navigate)) return;
        try {
            const updatedStatus = !owner.status;
            const response = await fetch(`${adminPanelBackendPath}/Users/UpdateOwner_status/${owner._id}`, {
                method: "PUT",
                headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "x-user": "admin" },
                body: JSON.stringify({ status: updatedStatus }),
            });
            const data = await response.json();
            if (HandleUnauthorized(data, logoutUser, navigate)) return;
            if (response.ok) {
                setOwners(owners.map(o => (o.ownerid === owner.ownerid ? { ...o, status: updatedStatus } : o)));
                setSuccessMessage(`${updatedStatus ? translations.ownerstatusactive : translations.ownerstatusinactive}`);
            } else {
                setWarningMessage(data.message || translations.servererror);
                setShowWarning(true);
            }
        } catch {
            setWarningMessage(translations.servererror);
            setShowWarning(true);
        }
    };

    const handleImpersonate = (owner) => {
        if (!CheckToken(token, logoutUser, navigate)) return;
        if (!owner.status) {
            setWarningMessage(translations.cannotimpersonateinactive);
            setShowWarning(true);
            return;
        }
        setConfirmImpersonateOwner(owner);
    };

    const handleConfirmImpersonate = async () => {
        const owner = confirmImpersonateOwner;
        if (!owner) return;
        if (!CheckToken(token, logoutUser, navigate)) return;

        try {
            setImpersonatingId(owner._id);
            const response = await fetch(`${adminPanelBackendPath}/Users/ImpersonateOwner/${owner._id}`, {
                method: "POST",
                headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "x-user": "admin" },
            });
            const data = await response.json();
            if (HandleUnauthorized(data, logoutUser, navigate)) {
                setConfirmImpersonateOwner(null);
                return;
            }

            const redirectUrl = data?.redirectUrl;
            if (response.ok && redirectUrl) {
                window.open(redirectUrl, '_blank', 'noopener,noreferrer');
                const ownerName = [owner.ownerfirstname, owner.ownerlastname].filter(Boolean).join(" ") || translations.tenant;
                setSuccessMessage(`${translations.loginastenant}: ${ownerName}`);
                setConfirmImpersonateOwner(null);
            } else {
                setConfirmImpersonateOwner(null);
                setWarningMessage(data?.message || translations.servererror);
                setShowWarning(true);
            }
        } catch {
            setConfirmImpersonateOwner(null);
            setWarningMessage(translations.servererror);
            setShowWarning(true);
        } finally {
            setImpersonatingId(null);
        }
    };

    const handleWarningClose = () => setShowWarning(false);
    const handleCloseAlert = () => setSuccessMessage("");

    return (<>
        {showWarning && <WarningModal message={warningMessage} onClose={handleWarningClose} />}
        {loading ? (
            <TableSkeleton columns={5} rows={8} hasAvatar />
        ) : (
            <div className="tablediv">
                <table className="ownertable">
                    <thead>
                        <tr>
                            <th onClick={() => sortOwners("ownername")}>
                                {translations.Owner} {renderSortIcon("ownername")}
                            </th>
                            <th onClick={() => sortOwners("email")}>
                                {translations.Email} {renderSortIcon("email")}
                            </th>
                            <th onClick={() => sortOwners("phone")}>
                                {translations.Phone} {renderSortIcon("phone")}
                            </th>
                            <th onClick={() => sortOwners("status")}>
                                {translations.status} {renderSortIcon("status")}
                            </th>
                            <th>{translations.action}</th>
                        </tr>
                    </thead>
                    <tbody>
                        {visibleOwners.length > 0 ? (
                            visibleOwners.map((owner) => (
                                <tr key={owner._id}>
                                    <td>
                                        <div className="container">
                                            <img
                                                src={owner.profileimage || profilePlaceholder}
                                                alt={`${owner.ownerfirstname} ${owner.ownerlastname}`}
                                            />
                                            <span>{owner.ownerfirstname} {owner.ownerlastname}</span>
                                        </div>
                                    </td>
                                    <td>{owner.email || "—"}</td>
                                    <td>{owner.phone || "—"}</td>
                                    <td>
                                        <CustomSwitch
                                            checked={!!owner.status}
                                            onChange={() => handleStatusChange(owner)}
                                        />
                                    </td>
                                    <td>
                                        <Tooltip
                                            title={
                                                !owner.status
                                                    ? translations.cannotimpersonateinactive
                                                    : translations.loginastenant
                                            }
                                            arrow
                                            placement="top"
                                        >
                                            <span>
                                                <button
                                                    type="button"
                                                    className="impersonate-action-btn"
                                                    onClick={() => handleImpersonate(owner)}
                                                    disabled={impersonatingId === owner._id || !owner.status}
                                                    aria-label={translations.loginastenant}
                                                >
                                                    {impersonatingId === owner._id ? (
                                                        <CircularProgress size={16} color="inherit" />
                                                    ) : (
                                                        <>
                                                            <Launch className="impersonate-action-icon" />
                                                            <span className="impersonate-action-text">
                                                                {translations.loginastenant}
                                                            </span>
                                                        </>
                                                    )}
                                                </button>
                                            </span>
                                        </Tooltip>
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan="5">{translations.nodatafound}</td>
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

        {confirmImpersonateOwner && (
            <>
                <div className="modal fade show" style={{ display: "block", zIndex: 99999 }} tabIndex="-1">
                    <div className="modal-dialog modal-dialog-centered">
                        <div className="modal-content">
                            <div className="modal-header">
                                <h5 className="modal-title">{translations.confirmtenantimpersonation}</h5>
                                <button
                                    type="button"
                                    className="btn-close closebtn"
                                    onClick={() => setConfirmImpersonateOwner(null)}
                                    disabled={Boolean(impersonatingId)}
                                    aria-label={translations.Close}
                                />
                            </div>
                            <div className="modal-body">
                                <p>
                                    {translations.confirmtenantimpersonationdesc.replace(
                                        "{name}",
                                        [confirmImpersonateOwner.ownerfirstname, confirmImpersonateOwner.ownerlastname].filter(Boolean).join(" ") || confirmImpersonateOwner.email || ""
                                    )}
                                </p>
                                <p className="text-muted mb-0" style={{ fontSize: "0.875rem" }}>
                                    {translations.impersonationauditnotice}
                                </p>
                            </div>
                            <div className="modal-footer">
                                <button
                                    type="button"
                                    className="btn btn-secondary"
                                    onClick={() => setConfirmImpersonateOwner(null)}
                                    disabled={Boolean(impersonatingId)}
                                >
                                    {translations.cancel}
                                </button>
                                <button
                                    type="button"
                                    className="btn btn-primary"
                                    onClick={handleConfirmImpersonate}
                                    disabled={Boolean(impersonatingId)}
                                >
                                    {impersonatingId ? <CircularProgress size={16} color="inherit" /> : translations.continue}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="modal-backdrop fade show" style={{ zIndex: 99998 }}></div>
            </>
        )}

        {successMessage && <AlertMessage message={successMessage} onClose={handleCloseAlert} />}
    </>);
};

export default GetOwner;