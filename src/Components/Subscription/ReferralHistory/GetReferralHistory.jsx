import ArrowDownward from '@mui/icons-material/ArrowDownward';
import ArrowUpward from '@mui/icons-material/ArrowUpward';
import UnfoldMore from '@mui/icons-material/UnfoldMore';
import Visibility from '@mui/icons-material/Visibility';
import { IconButton, Tooltip } from '@mui/material';
import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from "react-router-dom";
import { useAuth } from '../../../Middleware/Auth';
import TableSkeleton from '../../../Pages/Custom/TableSkeleton';
import Pagination from '../../../Pages/Custom/Pagination';
import WarningModal from '../../../Pages/Custom/WarningModal';
import '../../../Scss/Subscription/ReferralHistory/getreferralhistory.scss';
import CheckToken from '../../../utils/CheckToken';
import HandleUnauthorized from '../../../utils/HandleUnauthorized';
import { useLanguage } from '../../../Context/LanguageContext';
import useDebounce from '../../../hooks/useDebounce';
import profilePlaceholder from '../../../assets/profile-placeholder.png';

const GetReferralHistory = ({ searchValue }) => {
    const navigate = useNavigate();
    const { logoutUser } = useAuth();
    const { translations } = useLanguage();
    const adminPanelBackendPath = import.meta.env.VITE_BACKEND_URL;
    const tokenname = import.meta.env.VITE_AdminTOKEN_NAME;
    const token = localStorage.getItem(tokenname);

    const [loading, setLoading] = useState(true);
    const [warningMessage, setWarningMessage] = useState("");
    const [showWarning, setShowWarning] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [totalRecords, setTotalRecords] = useState(0);
    const [totalPages, setTotalPages] = useState(1);
    const [sortColumn, setSortColumn] = useState("ownername");
    const [sortDirection, setSortDirection] = useState("desc");
    const [referralHistory, setReferralHistory] = useState([]);

    const debouncedSearch = useDebounce(searchValue, 350);

    // Reset pagination to page 1 whenever search or pageSize changes
    useEffect(() => {
        setCurrentPage(1);
    }, [debouncedSearch, pageSize]);

    const fetchReferralHistory = useCallback(async () => {
        if (!CheckToken(token, logoutUser, navigate)) return;

        try {
            setLoading(true);
            const queryParams = new URLSearchParams();
            queryParams.set("page", currentPage);
            queryParams.set("limit", pageSize);
            if (sortColumn) queryParams.set("sortBy", sortColumn);
            if (sortDirection) queryParams.set("order", sortDirection);
            if (debouncedSearch?.trim()) queryParams.set("search", debouncedSearch.trim());

            const response = await fetch(`${adminPanelBackendPath}/Subscription/GetReferralHistory?${queryParams.toString()}`, {
                method: "GET",
                headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "x-user": "admin" },
            });
            const data = await response.json();
            if (HandleUnauthorized(data, logoutUser, navigate)) return;

            if (response.ok) {
                const normalizedData = Array.isArray(data.referralHistory) ? data.referralHistory : (Array.isArray(data) ? data : []);
                setReferralHistory(normalizedData);
                if (typeof data.totalRecords === 'number') {
                    setTotalRecords(data.totalRecords);
                    setTotalPages(data.totalPages || 1);
                } else {
                    setTotalRecords(normalizedData.length);
                    setTotalPages(Math.ceil(normalizedData.length / pageSize) || 1);
                }
            } else {
                setWarningMessage(translations.servererror);
                setShowWarning(true);
            }
        } catch {
            setWarningMessage(translations.servererror);
            setShowWarning(true);
        } finally {
            setLoading(false);
        }
    }, [currentPage, pageSize, sortColumn, sortDirection, debouncedSearch, token, navigate, logoutUser, adminPanelBackendPath, translations]);

    useEffect(() => {
        fetchReferralHistory();
    }, [fetchReferralHistory]);

    const renderSortIcon = (column) => {
        if (sortColumn !== column) return <UnfoldMore fontSize="small" />;
        return sortDirection === "asc" ? <ArrowUpward fontSize="small" /> : <ArrowDownward fontSize="small" />;
    };

    const sortReferralHistory = (column) => {
        const direction = sortColumn === column && sortDirection === "asc" ? "desc" : "asc";
        setSortColumn(column);
        setSortDirection(direction);
        setCurrentPage(1);
    };

    const visibleHistory = Array.isArray(referralHistory) ? referralHistory : [];

    const handleViewReferralDetail = (history) => {
        const ownerId = history.ownerdocid;
        navigate(`/Reports/ReferralDetail/${ownerId}`, {
            state: {
                referralData: history
            }
        });
    };

    return (
        <>
            {showWarning && <WarningModal message={warningMessage} onClose={() => setShowWarning(false)} />}
            {loading ? (
                <TableSkeleton columns={5} rows={7} hasAvatar />
            ) : (
                <div className="tablediv">
                    <table className="referralhistorytable">
                        <thead>
                            <tr>
                                <th onClick={() => sortReferralHistory("ownername")}>
                                    {translations.Owner} {renderSortIcon("ownername")}
                                </th>
                                <th onClick={() => sortReferralHistory("totalreferralpoint")}>
                                    {translations.totalreferralpoints} {renderSortIcon("totalreferralpoint")}
                                </th>
                                <th onClick={() => sortReferralHistory("redeemedpoint")}>
                                    {translations.redeemedpoints} {renderSortIcon("redeemedpoint")}
                                </th>
                                <th onClick={() => sortReferralHistory("referralpoint")}>
                                    {translations.availablereferralpoints} {renderSortIcon("referralpoint")}
                                </th>
                                <th onClick={() => sortReferralHistory("referralcount")}>
                                    {translations.totalreferrals} {renderSortIcon("referralcount")}
                                </th>
                                <th>{translations.action}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {visibleHistory.length > 0 ? (
                                visibleHistory.map((row, index) => (
                                    <tr key={`${row.ownerid || row._id || index}`}>
                                        <td className="owner-cell">
                                            <div className="container owner-container">
                                                <img
                                                    className="owner-image"
                                                    src={row.profileurl || profilePlaceholder}
                                                    alt={row.ownername || ""}
                                                />
                                                <div className="owner-details">
                                                    <span className="owner-name">{row.ownername || "—"}</span>
                                                    <span className="owner-email">{row.email || "—"}</span>
                                                </div>
                                            </div>
                                        </td>
                                        <td>{row.totalreferralpoint ?? 0}</td>
                                        <td>{row.redeemedpoint ?? 0}</td>
                                        <td>{row.referralpoint ?? 0}</td>
                                        <td>{row.referralcount ?? 0}</td>
                                        <td>
                                            <div className="action-buttons">
                                                <Tooltip title={translations.View}>
                                                    <IconButton
                                                        size="small"
                                                        onClick={() => handleViewReferralDetail(row)}
                                                        className="action-icon view-icon"
                                                        aria-label={translations.View}
                                                    >
                                                        <Visibility fontSize="small" />
                                                    </IconButton>
                                                </Tooltip>
                                            </div>
                                        </td>
                                    </tr>
                                ))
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
        </>
    );
};

export default GetReferralHistory;