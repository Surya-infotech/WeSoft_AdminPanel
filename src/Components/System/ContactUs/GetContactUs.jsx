import ArrowDownward from '@mui/icons-material/ArrowDownward';
import ArrowUpward from '@mui/icons-material/ArrowUpward';
import UnfoldMore from '@mui/icons-material/UnfoldMore';
import ViewIcon from '@mui/icons-material/Visibility';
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
import ContactEmailModal from './ContactEmailModal';
import '../../../Scss/System/ContactUs/getcontactus.scss';

const GetContactUs = ({ searchValue, emailAllTrigger }) => {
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
    const [contactList, setContactList] = useState([]);
    const [viewModalContact, setViewModalContact] = useState(null);

    // Email & Selection States
    const [selectedContactIds, setSelectedContactIds] = useState([]);
    const [emailModalOpen, setEmailModalOpen] = useState(false);
    const [emailModalMode, setEmailModalMode] = useState('selected'); // 'all' | 'selected' | 'single'
    const [emailSingleContact, setEmailSingleContact] = useState(null);

    const debouncedSearch = useDebounce(searchValue, 350);

    // Reset pagination and selection whenever search or pageSize changes
    useEffect(() => {
        setCurrentPage(1);
        setSelectedContactIds([]);
    }, [debouncedSearch, pageSize]);

    // Clear selection when page changes
    useEffect(() => {
        setSelectedContactIds([]);
    }, [currentPage]);

    // Handle trigger for Email All from parent header
    useEffect(() => {
        if (emailAllTrigger) {
            setEmailModalMode('all');
            setEmailSingleContact(null);
            setEmailModalOpen(true);
        }
    }, [emailAllTrigger]);

    const fetchContactUs = useCallback(async () => {
        if (!CheckToken(token, logoutUser, navigate)) return;

        try {
            setLoading(true);
            const queryParams = new URLSearchParams();
            queryParams.set("page", currentPage);
            queryParams.set("limit", pageSize);
            if (sortColumn) queryParams.set("sortBy", sortColumn);
            if (sortDirection) queryParams.set("order", sortDirection);
            if (debouncedSearch?.trim()) queryParams.set("search", debouncedSearch.trim());

            const response = await fetch(`${adminPanelBackendPath}/System/GetContactUs?${queryParams.toString()}`, {
                method: 'GET',
                headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'x-user': 'admin' },
            });
            const data = await response.json();
            if (HandleUnauthorized(data, logoutUser, navigate)) return;

            if (response.ok) {
                if (data && typeof data.totalRecords === 'number') {
                    setContactList(Array.isArray(data.data) ? data.data : []);
                    setTotalRecords(data.totalRecords);
                    setTotalPages(data.totalPages || 1);
                } else {
                    const list = Array.isArray(data) ? data : (data != null ? [data] : []);
                    setContactList(list);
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
        fetchContactUs();
    }, [fetchContactUs]);

    const renderSortIcon = (column) => {
        if (sortColumn !== column) return <UnfoldMore fontSize="small" />;
        return sortDirection === 'asc' ? (
            <ArrowUpward fontSize="small" />
        ) : (
            <ArrowDownward fontSize="small" />
        );
    };

    const sortContactList = (column) => {
        const direction = sortColumn === column && sortDirection === 'asc' ? 'desc' : 'asc';
        setSortColumn(column);
        setSortDirection(direction);
        setCurrentPage(1);
    };

    const handleToggleSelect = (id) => {
        setSelectedContactIds((prev) =>
            prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
        );
    };

    const handleToggleSelectAll = () => {
        if (contactList.length > 0 && selectedContactIds.length === contactList.length) {
            setSelectedContactIds([]);
        } else {
            setSelectedContactIds(contactList.map((c) => c._id));
        }
    };

    const handleDeselectAll = () => {
        setSelectedContactIds([]);
    };

    const handleOpenEmailModal = (mode, contact = null) => {
        setEmailModalMode(mode);
        setEmailSingleContact(contact);
        setEmailModalOpen(true);
    };

    const handleWarningClose = () => setShowWarning(false);
    const handleCloseAlert = () => setSuccessMessage('');
    const handleCloseViewModal = () => setViewModalContact(null);

    const isAllPageSelected = contactList.length > 0 && selectedContactIds.length === contactList.length;

    return (
        <>
            {showWarning && (
                <WarningModal message={warningMessage} onClose={handleWarningClose} />
            )}
            {loading ? (
                <TableSkeleton columns={5} rows={7} />
            ) : (
                <>
                    {selectedContactIds.length > 0 && (
                        <div className="contactus-selection-bar">
                            <button
                                type="button"
                                className="selection-btn-email"
                                onClick={() => handleOpenEmailModal('selected')}
                                title={`${translations.sendemailtoselected} (${selectedContactIds.length})`}
                            >
                                <MailOutlineIcon fontSize="small" />
                                <span>{translations.sendemail} ({selectedContactIds.length})</span>
                            </button>
                            <button
                                type="button"
                                className="selection-btn-deselect"
                                onClick={handleDeselectAll}
                                title={translations.deselectall}
                            >
                                {translations.deselect}
                            </button>
                        </div>
                    )}
                    <div className="tablediv">
                        <table className="contactustable">
                            <thead>
                                <tr>
                                    <th className="contactus-checkbox-th">
                                        <input
                                            type="checkbox"
                                            className="contactus-checkbox"
                                            checked={isAllPageSelected}
                                            onChange={handleToggleSelectAll}
                                            aria-label={translations.selectallrows}
                                        />
                                    </th>
                                    <th onClick={() => sortContactList('fullname')}>
                                        {translations.FullName} {renderSortIcon('fullname')}
                                    </th>
                                    <th className="contactus-message-th" onClick={() => sortContactList('message')}>
                                        {translations.Message} {renderSortIcon('message')}
                                    </th>
                                    <th onClick={() => sortContactList('createdAt')}>
                                        {translations.createdAt} {renderSortIcon('createdAt')}
                                    </th>
                                    <th className="contactus-view-th">
                                        {translations.View}
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {contactList.length > 0 ? (
                                    contactList.map((contact) => {
                                        const isSelected = selectedContactIds.includes(contact._id);
                                        return (
                                            <tr
                                                key={contact._id}
                                                className={isSelected ? 'contactus-row--selected' : ''}
                                            >
                                                <td className="contactus-checkbox-td">
                                                    <input
                                                        type="checkbox"
                                                        className="contactus-checkbox"
                                                        checked={isSelected}
                                                        onChange={() => handleToggleSelect(contact._id)}
                                                        aria-label={`${translations.select} ${contact.fullname || translations.contact}`}
                                                    />
                                                </td>
                                                <td className="contactus-owner-cell">
                                                    <div className="contactus-owner-details">
                                                        <span className="contactus-owner-name">
                                                            {contact.fullname || '-'}
                                                        </span>
                                                        <span className="contactus-owner-email">
                                                            {contact.email || '-'}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="contactus-message-cell">
                                                    <div className="contactus-message-text" title={contact.message || ''}>
                                                        {contact.message || '-'}
                                                    </div>
                                                </td>
                                                <td>
                                                    {contact.createdAt || '-'}
                                                </td>
                                                <td className="contactus-view-td">
                                                    <div className="contactus-actions-wrap action-buttons">
                                                        <Tooltip title={translations.replysendemail} arrow placement="top">
                                                            <IconButton
                                                                onClick={() => handleOpenEmailModal('single', contact)}
                                                                aria-label={translations.sendemail}
                                                                className="action-icon reply-icon"
                                                                size="small"
                                                            >
                                                                <MailOutlineIcon fontSize="small" />
                                                            </IconButton>
                                                        </Tooltip>
                                                        <Tooltip title={translations.View} arrow placement="top">
                                                            <IconButton
                                                                onClick={() => setViewModalContact(contact)}
                                                                aria-label={translations.View}
                                                                className="action-icon view-icon"
                                                                size="small"
                                                            >
                                                                <ViewIcon fontSize="small" />
                                                            </IconButton>
                                                        </Tooltip>
                                                    </div>
                                                </td>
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

            {successMessage && (
                <AlertMessage message={successMessage} onClose={handleCloseAlert} />
            )}

            {/* View Details Modal */}
            {viewModalContact && (
                <div
                    className="modal fade show contactus-view-modal"
                    style={{ display: 'block' }}
                    tabIndex="-1"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="contactus-view-modal-title"
                >
                    <div className="contactus-view-modal-backdrop" onClick={handleCloseViewModal} />
                    <div className="contactus-view-modal-dialog-wrapper">
                        <div className="modal-dialog modal-dialog-centered">
                            <div className="modal-content">
                                <div className="modal-header">
                                    <h5 id="contactus-view-modal-title" className="modal-title">
                                        {translations.ContactDetails}
                                    </h5>
                                    <button
                                        type="button"
                                        className="btn-close"
                                        onClick={handleCloseViewModal}
                                        aria-label={translations.Close}
                                    />
                                </div>
                                <div className="modal-body contactus-view-modal-body">
                                    <div className="contactus-view-row">
                                        <span className="contactus-view-label">
                                            {translations.FullName}:
                                        </span>
                                        <span className="contactus-view-value">
                                            {viewModalContact.fullname || '-'}
                                        </span>
                                    </div>
                                    <div className="contactus-view-row">
                                        <span className="contactus-view-label">{translations.Email}:</span>
                                        <span className="contactus-view-value">
                                            {viewModalContact.email || '-'}
                                        </span>
                                    </div>
                                    <div className="contactus-view-row contactus-view-row-message">
                                        <span className="contactus-view-label">
                                            {translations.Message}:
                                        </span>
                                        <span className="contactus-view-value contactus-view-message">
                                            {viewModalContact.message || '-'}
                                        </span>
                                    </div>
                                    <div className="contactus-view-row">
                                        <span className="contactus-view-label">{translations.createdAt}:</span>
                                        <span className="contactus-view-value">
                                            {viewModalContact.createdAt || '-'}
                                        </span>
                                    </div>
                                </div>
                                <div className="modal-footer">
                                    <button
                                        type="button"
                                        className="btn btn-outline-success me-auto"
                                        onClick={() => {
                                            const target = viewModalContact;
                                            handleCloseViewModal();
                                            handleOpenEmailModal('single', target);
                                        }}
                                    >
                                        <MailOutlineIcon fontSize="small" className="me-1" />
                                        {translations.replyviaemail}
                                    </button>
                                    <button
                                        type="button"
                                        className="btn btn-primary"
                                        onClick={handleCloseViewModal}
                                    >
                                        {translations.Close}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Email Composer Modal */}
            <ContactEmailModal
                open={emailModalOpen}
                onClose={() => setEmailModalOpen(false)}
                mode={emailModalMode}
                selectedContacts={
                    emailModalMode === 'single' && emailSingleContact
                        ? [emailSingleContact]
                        : contactList.filter((c) => selectedContactIds.includes(c._id))
                }
                totalCount={totalRecords}
                onSuccess={(msg) => {
                    setSuccessMessage(msg);
                    setSelectedContactIds([]);
                }}
                translations={translations}
            />
        </>
    );
};

export default GetContactUs;