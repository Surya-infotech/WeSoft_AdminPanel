import ArrowDownward from '@mui/icons-material/ArrowDownward';
import ArrowUpward from '@mui/icons-material/ArrowUpward';
import UnfoldMore from '@mui/icons-material/UnfoldMore';
import { Tooltip } from '@mui/material';
import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../Middleware/Auth';
import { useLanguage } from '../../../Context/LanguageContext';
import CheckToken from '../../../utils/CheckToken';
import HandleUnauthorized from '../../../utils/HandleUnauthorized';
import TableSkeleton from '../../../Pages/Custom/TableSkeleton';
import Pagination from '../../../Pages/Custom/Pagination';
import WarningModal from '../../../Pages/Custom/WarningModal';
import useDebounce from '../../../hooks/useDebounce';
import '../../../Scss/System/HelpCenter/gethelpcenter.scss';

const GetHelpCenter = ({ searchValue }) => {
    const navigate = useNavigate();
    const { logoutUser } = useAuth();
    const { translations } = useLanguage();
    const adminPanelBackendPath = import.meta.env.VITE_BACKEND_URL;
    const tokenname = import.meta.env.VITE_AdminTOKEN_NAME;
    const token = localStorage.getItem(tokenname);

    const [loading, setLoading] = useState(true);
    const [warningMessage, setWarningMessage] = useState('');
    const [showWarning, setShowWarning] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [totalRecords, setTotalRecords] = useState(0);
    const [totalPages, setTotalPages] = useState(1);
    const [sortColumn, setSortColumn] = useState('updatedAt');
    const [sortDirection, setSortDirection] = useState('desc');
    const [helpCenterList, setHelpCenterList] = useState([]);

    const debouncedSearch = useDebounce(searchValue, 350);

    // Reset pagination to page 1 whenever search or pageSize changes
    useEffect(() => {
        setCurrentPage(1);
    }, [debouncedSearch, pageSize]);

    const handleViewTicketDetail = (ticket) => {
        if (!ticket?._id) {
            setWarningMessage(translations.helpcenternotfound);
            setShowWarning(true);
            return;
        }
        navigate(`/System/HelpCenterDetail/${ticket._id}`);
    };

    const fetchHelpCenter = useCallback(async () => {
        if (!CheckToken(token, logoutUser, navigate)) return;

        try {
            setLoading(true);
            const queryParams = new URLSearchParams();
            queryParams.set("page", currentPage);
            queryParams.set("limit", pageSize);
            if (sortColumn) queryParams.set("sortBy", sortColumn);
            if (sortDirection) queryParams.set("order", sortDirection);
            if (debouncedSearch?.trim()) queryParams.set("search", debouncedSearch.trim());

            const response = await fetch(`${adminPanelBackendPath}/System/GetHelpCenter?${queryParams.toString()}`, {
                method: 'GET',
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json',
                    'x-user': 'admin',
                },
            });
            const data = await response.json();
            if (HandleUnauthorized(data, logoutUser, navigate)) return;

            if (response.ok) {
                if (data && typeof data.totalRecords === 'number') {
                    setHelpCenterList(Array.isArray(data.data) ? data.data : []);
                    setTotalRecords(data.totalRecords);
                    setTotalPages(data.totalPages || 1);
                } else {
                    const list = Array.isArray(data) ? data : (data != null ? [data] : []);
                    setHelpCenterList(list);
                    setTotalRecords(list.length);
                    setTotalPages(Math.ceil(list.length / pageSize) || 1);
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
        fetchHelpCenter();
    }, [fetchHelpCenter]);

    const getStatusLabel = (status) => {
        const key = (status || '').toLowerCase();
        const statusMap = {
            pending: translations.pending,
            open: translations.helpcenteropen,
            resolved: translations.helpcenterresolved,
        };
        return statusMap[key] || status || '-';
    };

    const getUserTypeLabel = (usertype) => {
        const key = (usertype || '').toLowerCase();
        const typeMap = {
            admin: translations.System,
            owner: translations.Owner,
            employee: translations.Employee,
            customer: translations.Customer,
        };
        return typeMap[key] || usertype || '-';
    };

    const renderSortIcon = (column) => {
        if (sortColumn !== column) return <UnfoldMore fontSize="small" />;
        return sortDirection === 'asc' ? (
            <ArrowUpward fontSize="small" />
        ) : (
            <ArrowDownward fontSize="small" />
        );
    };

    const sortHelpCenterList = (column) => {
        const direction = sortColumn === column && sortDirection === 'asc' ? 'desc' : 'asc';
        setSortColumn(column);
        setSortDirection(direction);
        setCurrentPage(1);
    };

    const visibleTickets = Array.isArray(helpCenterList) ? helpCenterList : [];

    const getStatusClass = (status) => {
        const key = (status || '').toLowerCase();
        if (key === 'open') return 'helpcenter-status-open';
        if (key === 'resolved') return 'helpcenter-status-resolved';
        return 'helpcenter-status-pending';
    };

    return (
        <>
            {showWarning && (
                <WarningModal message={warningMessage} onClose={() => setShowWarning(false)} />
            )}
            {loading ? (
                <TableSkeleton columns={6} rows={7} />
            ) : (
                <div className="tablediv">
                    <table className="helpcentertable">
                        <thead>
                            <tr>
                                <th onClick={() => sortHelpCenterList('ticketid')}>
                                    {translations.ticketid} {renderSortIcon('ticketid')}
                                </th>
                                <th onClick={() => sortHelpCenterList('username')}>
                                    {translations.username} {renderSortIcon('username')}
                                </th>
                                <th onClick={() => sortHelpCenterList('usertype')}>
                                    {translations.usertype} {renderSortIcon('usertype')}
                                </th>
                                <th
                                    className="helpcenter-issuename-th"
                                    onClick={() => sortHelpCenterList('issuename')}
                                >
                                    {translations.issuename} {renderSortIcon('issuename')}
                                </th>
                                <th onClick={() => sortHelpCenterList('status')}>
                                    {translations.status} {renderSortIcon('status')}
                                </th>
                                <th onClick={() => sortHelpCenterList('createdAt')}>
                                    {translations.CreatedDate} {renderSortIcon('createdAt')}
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {visibleTickets.length > 0 ? (
                                visibleTickets.map((ticket) => (
                                    <tr key={ticket._id}>
                                        <td
                                            className="tdclick"
                                            onClick={() => ticket._id && handleViewTicketDetail(ticket)}
                                        >
                                            <Tooltip
                                                title={translations.viewhelpcenterdetails}
                                                arrow
                                            >
                                                <span>#{ticket.ticketid ?? '—'}</span>
                                            </Tooltip>
                                        </td>
                                        <td>{ticket.username || '-'}</td>
                                        <td>{getUserTypeLabel(ticket.usertype)}</td>
                                        <td className="helpcenter-issuename-cell" title={ticket.issuename || ''}>
                                            {ticket.issuename || '-'}
                                        </td>
                                        <td>
                                            <span className={`helpcenter-status-badge ${getStatusClass(ticket.status)}`}>
                                                {getStatusLabel(ticket.status)}
                                            </span>
                                        </td>
                                        <td>{ticket.createdAt || '-'}</td>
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

export default GetHelpCenter;