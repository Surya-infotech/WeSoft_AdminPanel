import ArrowDownward from '@mui/icons-material/ArrowDownward';
import ArrowUpward from '@mui/icons-material/ArrowUpward';
import UnfoldMore from '@mui/icons-material/UnfoldMore';
import MailOutlineIcon from '@mui/icons-material/MailOutline';
import { IconButton, Tooltip } from '@mui/material';
import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../Middleware/Auth';
import { useLanguage } from '../../../Context/LanguageContext';
import CheckToken from '../../../utils/CheckToken';
import HandleUnauthorized from '../../../utils/HandleUnauthorized';
import TableSkeleton from '../../../Pages/Custom/TableSkeleton';
import Pagination from '../../../Pages/Custom/Pagination';
import WarningModal from '../../../Pages/Custom/WarningModal';
import AlertMessage from '../../../Pages/Custom/AlertMessage';
import useDebounce from '../../../hooks/useDebounce';
import SubscriberEmailModal from './SubscriberEmailModal';
import '../../../Scss/System/Subscribers/getsubscribers.scss';

const GetSubscribers = ({ searchValue, filterStatus = 'all', emailAllTrigger = 0 }) => {
    const navigate = useNavigate();
    const { logoutUser } = useAuth();
    const { translations } = useLanguage();
    const adminPanelBackendPath = import.meta.env.VITE_BACKEND_URL;
    const tokenname = import.meta.env.VITE_AdminTOKEN_NAME;
    const token = localStorage.getItem(tokenname);

    const [loading, setLoading] = useState(true);
    const [warningMessage, setWarningMessage] = useState('');
    const [showWarning, setShowWarning] = useState(false);
    const [successMessage, setSuccessMessage] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [totalRecords, setTotalRecords] = useState(0);
    const [totalPages, setTotalPages] = useState(1);
    const [sortColumn, setSortColumn] = useState('createdAt');
    const [sortDirection, setSortDirection] = useState('desc');
    const [subscriberList, setSubscriberList] = useState([]);

    // Selection & Email Modal States
    const [selectedSubscriberIds, setSelectedSubscriberIds] = useState([]);
    const [emailModalOpen, setEmailModalOpen] = useState(false);
    const [emailModalMode, setEmailModalMode] = useState('selected'); // 'all' | 'selected' | 'single'
    const [emailModalSingleSubscriber, setEmailModalSingleSubscriber] = useState(null);

    const debouncedSearch = useDebounce(searchValue, 350);

    // Reset pagination to page 1 whenever search, filterStatus or pageSize changes
    useEffect(() => {
        setCurrentPage(1);
        setSelectedSubscriberIds([]);
    }, [debouncedSearch, filterStatus, pageSize]);

    // Clear selection when page changes
    useEffect(() => {
        setSelectedSubscriberIds([]);
    }, [currentPage]);

    // Listen to parent "Email All" button trigger
    useEffect(() => {
        if (emailAllTrigger > 0) {
            setEmailModalMode('all');
            setEmailModalSingleSubscriber(null);
            setEmailModalOpen(true);
        }
    }, [emailAllTrigger]);

    const fetchSubscribers = useCallback(async () => {
        if (!CheckToken(token, logoutUser, navigate)) return;
        try {
            setLoading(true);
            const queryParams = new URLSearchParams();
            queryParams.set("page", currentPage);
            queryParams.set("limit", pageSize);
            if (sortColumn) queryParams.set("sortBy", sortColumn);
            if (sortDirection) queryParams.set("order", sortDirection);
            if (debouncedSearch?.trim()) queryParams.set("search", debouncedSearch.trim());
            if (filterStatus && filterStatus !== 'all') queryParams.set("status", filterStatus);

            const response = await fetch(`${adminPanelBackendPath}/System/GetSubscribers?${queryParams.toString()}`, {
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
                    setSubscriberList(Array.isArray(data.data) ? data.data : []);
                    setTotalRecords(data.totalRecords);
                    setTotalPages(data.totalPages || 1);
                } else {
                    const list = Array.isArray(data) ? data : (data != null ? [data] : []);
                    setSubscriberList(list);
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
    }, [currentPage, pageSize, sortColumn, sortDirection, debouncedSearch, filterStatus, token, navigate, logoutUser, adminPanelBackendPath, translations]);

    useEffect(() => {
        fetchSubscribers();
    }, [fetchSubscribers]);

    const renderSortIcon = (column) => {
        if (sortColumn !== column) return <UnfoldMore fontSize="small" />;
        return sortDirection === 'asc' ? <ArrowUpward fontSize="small" /> : <ArrowDownward fontSize="small" />;
    };

    const handleSort = (column) => {
        const direction = sortColumn === column && sortDirection === 'asc' ? 'desc' : 'asc';
        setSortColumn(column);
        setSortDirection(direction);
        setCurrentPage(1);
    };

    const handleToggleSelect = (id) => {
        setSelectedSubscriberIds((prev) =>
            prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
        );
    };

    const handleToggleSelectAll = () => {
        if (subscriberList.length > 0 && selectedSubscriberIds.length === subscriberList.length) {
            setSelectedSubscriberIds([]);
        } else {
            setSelectedSubscriberIds(subscriberList.map((s) => s._id));
        }
    };

    const handleDeselectAll = () => {
        setSelectedSubscriberIds([]);
    };

    const handleOpenEmailModal = (mode, subscriber = null) => {
        setEmailModalMode(mode);
        setEmailModalSingleSubscriber(subscriber);
        setEmailModalOpen(true);
    };

    const handleWarningClose = () => setShowWarning(false);
    const handleCloseAlert = () => setSuccessMessage('');

    const isAllPageSelected = subscriberList.length > 0 && selectedSubscriberIds.length === subscriberList.length;
    const isIndeterminate = selectedSubscriberIds.length > 0 && selectedSubscriberIds.length < subscriberList.length;

    return (
        <>
            {showWarning && <WarningModal message={warningMessage} onClose={handleWarningClose} />}
            {successMessage && <AlertMessage message={successMessage} onClose={handleCloseAlert} />}

            {loading ? (
                <TableSkeleton columns={6} rows={7} />
            ) : (
                <>
                    {/* Multi-selection Bar */}
                    {selectedSubscriberIds.length > 0 && (
                        <div className="subscribers-selection-bar">
                            <button
                                type="button"
                                className="selection-btn-email"
                                onClick={() => handleOpenEmailModal('selected')}
                            >
                                <MailOutlineIcon fontSize="small" />
                                <span>{translations.sendemail} ({selectedSubscriberIds.length})</span>
                            </button>
                            <button
                                type="button"
                                className="selection-btn-deselect"
                                onClick={handleDeselectAll}
                            >
                                {translations.deselect}
                            </button>
                        </div>
                    )}

                    <div className="tablediv">
                        <table className="subscriberstable">
                            <thead>
                                <tr>
                                    <th className="subscriber-checkbox-th">
                                        <input
                                            type="checkbox"
                                            className="subscriber-checkbox"
                                            checked={isAllPageSelected}
                                            ref={(el) => {
                                                if (el) el.indeterminate = isIndeterminate;
                                            }}
                                            onChange={handleToggleSelectAll}
                                            aria-label={translations.selectallsubscribers}
                                        />
                                    </th>
                                    <th onClick={() => handleSort('email')} style={{ cursor: 'pointer' }}>
                                        {translations.Email} {renderSortIcon('email')}
                                    </th>
                                    <th onClick={() => handleSort('source')} style={{ cursor: 'pointer' }}>
                                        {translations.Source} {renderSortIcon('source')}
                                    </th>
                                    <th onClick={() => handleSort('status')} style={{ cursor: 'pointer' }}>
                                        {translations.status} {renderSortIcon('status')}
                                    </th>
                                    <th onClick={() => handleSort('createdAt')} style={{ cursor: 'pointer' }}>
                                        {translations.SubscriptionDate} {renderSortIcon('createdAt')}
                                    </th>
                                    <th className="subscriber-action-th">
                                        {translations.action}
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {subscriberList.length > 0 ? (
                                    subscriberList.map((subscriber) => {
                                        const isSubscribed = (subscriber.status || 'Subscribed').toLowerCase() === 'subscribed';
                                        const isSelected = selectedSubscriberIds.includes(subscriber._id);
                                        return (
                                            <tr
                                                key={subscriber._id}
                                                className={isSelected ? 'subscriber-row--selected' : ''}
                                            >
                                                <td
                                                    className="subscriber-checkbox-td"
                                                    onClick={(e) => e.stopPropagation()}
                                                >
                                                    <input
                                                        type="checkbox"
                                                        className="subscriber-checkbox"
                                                        checked={isSelected}
                                                        onChange={() => handleToggleSelect(subscriber._id)}
                                                        aria-label={`${translations.select} ${subscriber.email}`}
                                                    />
                                                </td>
                                                <td className="subscriber-email-cell">
                                                    {subscriber.email || '-'}
                                                </td>
                                                <td className="subscriber-source-cell">
                                                    {subscriber.source || translations.website}
                                                </td>
                                                <td>
                                                    <span className={`status-chip ${isSubscribed ? 'subscribed' : 'unsubscribed'}`}>
                                                        {isSubscribed ? translations.subscribed : translations.unsubscribed}
                                                    </span>
                                                </td>
                                                <td>
                                                    {subscriber.createdAt || '-'}
                                                </td>
                                                <td className="subscriber-action-td">
                                                    <div className="subscriber-actions-wrap action-buttons">
                                                        <Tooltip title={translations.replysendemail} arrow placement="top">
                                                            <IconButton
                                                                onClick={() => handleOpenEmailModal('single', subscriber)}
                                                                aria-label={translations.sendemail}
                                                                className="action-icon reply-icon"
                                                                size="small"
                                                            >
                                                                <MailOutlineIcon fontSize="small" />
                                                            </IconButton>
                                                        </Tooltip>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                ) : (
                                    <tr>
                                        <td colSpan="6" style={{ textAlign: 'center', padding: '2rem' }}>
                                            {translations.nodatafound}
                                        </td>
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
                onPageSizeChange={(size) => {
                    setPageSize(size);
                    setCurrentPage(1);
                }}
                totalRecords={totalRecords}
            />

            {/* Email Composer Modal */}
            <SubscriberEmailModal
                open={emailModalOpen}
                onClose={() => setEmailModalOpen(false)}
                mode={emailModalMode}
                selectedSubscribers={
                    emailModalMode === 'single'
                        ? (emailModalSingleSubscriber ? [emailModalSingleSubscriber] : [])
                        : subscriberList.filter((s) => selectedSubscriberIds.includes(s._id))
                }
                totalCount={totalRecords}
                onSuccess={(msg) => {
                    setSuccessMessage(msg);
                    setSelectedSubscriberIds([]);
                }}
                translations={translations}
            />
        </>
    );
};

export default GetSubscribers;
