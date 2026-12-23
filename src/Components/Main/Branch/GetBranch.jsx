import ArrowDownward from '@mui/icons-material/ArrowDownward';
import ArrowUpward from '@mui/icons-material/ArrowUpward';
import UnfoldMore from '@mui/icons-material/UnfoldMore';
import FiberManualRecordIcon from '@mui/icons-material/FiberManualRecord';
import Tooltip from '@mui/material/Tooltip';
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
import "../../../Scss/Main/Branch/getbranch.scss";
import profilePlaceholder from '../../../assets/profile-placeholder.png';

const GetBranch = ({ searchValue, statusFilter = "all" }) => {
    const navigate = useNavigate();
    const { logoutUser } = useAuth();
    const { translations } = useLanguage();
    const adminPanelBackendPath = import.meta.env.VITE_BACKEND_URL;
    const tokenname = import.meta.env.VITE_AdminTOKEN_NAME;
    const [loading, setLoading] = useState(true);
    const [warningMessage, setWarningMessage] = useState("");
    const [showWarning, setShowWarning] = useState(false);
    const [successMessage, setSuccessMessage] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [totalRecords, setTotalRecords] = useState(0);
    const [totalPages, setTotalPages] = useState(1);
    const token = localStorage.getItem(tokenname);
    const [sortColumn, setSortColumn] = useState("branchname");
    const [sortDirection, setSortDirection] = useState("asc");
    const [branches, setBranches] = useState([]);

    const debouncedSearch = useDebounce(searchValue, 350);

    // Reset pagination to page 1 whenever search, status filter, or page size changes
    useEffect(() => {
        setCurrentPage(1);
    }, [debouncedSearch, statusFilter, pageSize]);

    const fetchBranches = useCallback(async () => {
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

            const response = await fetch(`${adminPanelBackendPath}/Main/GetAllBranches?${queryParams.toString()}`, {
                method: "GET",
                headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "x-user": "admin" },
            });
            const data = await response.json();
            if (HandleUnauthorized(data, logoutUser, navigate)) return;

            if (data && typeof data.totalRecords === "number") {
                setBranches(Array.isArray(data.data) ? data.data : []);
                setTotalRecords(data.totalRecords);
                setTotalPages(data.totalPages || 1);
            } else if (Array.isArray(data)) {
                setBranches(data);
                setTotalRecords(data.length);
                setTotalPages(Math.ceil(data.length / pageSize) || 1);
            } else {
                setBranches([]);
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
        fetchBranches();
    }, [fetchBranches]);

    const renderSortIcon = (column) => {
        if (sortColumn !== column) return <UnfoldMore fontSize="small" />;
        return sortDirection === "asc" ? <ArrowUpward fontSize="small" /> : <ArrowDownward fontSize="small" />;
    };

    const sortBranches = (column) => {
        const direction = sortColumn === column && sortDirection === "asc" ? "desc" : "asc";
        setSortColumn(column);
        setSortDirection(direction);
        setCurrentPage(1);
    };

    const visibleBranches = Array.isArray(branches) ? branches : [];

    const handleWarningClose = () => setShowWarning(false);
    const handleCloseAlert = () => setSuccessMessage("");

    return (<>
        {showWarning && <WarningModal message={warningMessage} onClose={handleWarningClose} />}
        {loading ? (
            <TableSkeleton columns={5} rows={8} />
        ) : (
            <div className="tablediv">
                <table className="branchtable">
                    <thead>
                        <tr>
                            <th onClick={() => sortBranches("branchname")}>
                                {translations.Branches} {renderSortIcon("branchname")}
                            </th>
                            <th onClick={() => sortBranches("businessname")}>
                                {translations.Business} {renderSortIcon("businessname")}
                            </th>
                            <th>
                                {translations.operationalStatus}
                            </th>
                            <th onClick={() => sortBranches("phone")}>
                                {translations.Phone} {renderSortIcon("phone")}
                            </th>
                            <th onClick={() => sortBranches("cityname")}>
                                {translations.City} {renderSortIcon("cityname")}
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {visibleBranches.length > 0 ? (
                            visibleBranches.map((branch) => {
                                const op = branch.operationalStatus || {};
                                return (
                                    <tr key={branch._id}>
                                        <td>
                                            <div className="container">
                                                <img
                                                    src={branch.imageUrl || profilePlaceholder}
                                                    alt={branch.branchname || ""}
                                                />
                                                <span>{branch.branchname}</span>
                                            </div>
                                        </td>
                                        <td>{branch.businessname}</td>
                                        <td>
                                            {op.isLive ? (
                                                <Tooltip
                                                    title={`${translations.shift} #${op.activeShift?.shiftNo || 1} ${translations.onlabel} ${op.activeShift?.posstationname || translations.pos} ${translations.openedby} ${op.activeShift?.openedByEmployeeName || translations.staff}`}
                                                    arrow
                                                    placement="top"
                                                >
                                                    <span className="live-status-pill pill-live">
                                                        <FiberManualRecordIcon className="pulsing-live-dot" />
                                                        {translations.liveposactive}
                                                    </span>
                                                </Tooltip>
                                            ) : op.status === 'Shift Closed' ? (
                                                <Tooltip
                                                    title={op.lastOrderAt ? `${translations.lastorderat} ${new Date(op.lastOrderAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : translations.shiftclosed}
                                                    arrow
                                                    placement="top"
                                                >
                                                    <span className="live-status-pill pill-closed">
                                                        <FiberManualRecordIcon className="static-closed-dot" />
                                                        {translations.shiftclosed}
                                                    </span>
                                                </Tooltip>
                                            ) : (
                                                <span className="live-status-pill pill-offline">
                                                    <FiberManualRecordIcon className="static-offline-dot" />
                                                    {translations.offline}
                                                </span>
                                            )}
                                        </td>
                                        <td>{branch.phone || "—"}</td>
                                        <td>{branch.cityname}</td>
                                    </tr>
                                );
                            })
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

        {successMessage && <AlertMessage message={successMessage} onClose={handleCloseAlert} />}
    </>);
};

export default GetBranch;