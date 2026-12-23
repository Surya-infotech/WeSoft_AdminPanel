import { useState, useMemo, useEffect } from 'react';
import ArrowDownward from '@mui/icons-material/ArrowDownward';
import ArrowUpward from '@mui/icons-material/ArrowUpward';
import UnfoldMore from '@mui/icons-material/UnfoldMore';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import Tooltip from '@mui/material/Tooltip';
import TableSkeleton from '../../../Pages/Custom/TableSkeleton';
import Pagination from '../../../Pages/Custom/Pagination';
import WarningModal from '../../../Pages/Custom/WarningModal';
import AlertMessage from '../../../Pages/Custom/AlertMessage';
import { useLanguage } from '../../../Context/LanguageContext';
import { getAuditCategoryLabel } from '../../../utils/auditCategoryHelpers';
import AuditLogDetailModal from './AuditLogDetailModal';
import useDebounce from '../../../hooks/useDebounce';
import '../../../Scss/System/AuditLogs/getauditlogs.scss';
import moment from 'moment';

const GetAuditLogs = ({ searchValue, selectedCategory, startDate, endDate, onLogsLoaded }) => {
    const { translations } = useLanguage();
    const [showWarning, setShowWarning] = useState(false);
    const [successMessage, setSuccessMessage] = useState('');
    const [selectedLog, setSelectedLog] = useState(null);

    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [sortColumn, setSortColumn] = useState('createdAt');
    const [sortDirection, setSortDirection] = useState('desc');

    const debouncedSearch = useDebounce(searchValue, 350);

    // Reset page to 1 whenever any filter changes
    useEffect(() => {
        setCurrentPage(1);
    }, [debouncedSearch, selectedCategory, startDate, endDate, pageSize, sortColumn, sortDirection]);

    const queryParams = useMemo(() => {
        const params = {
            page: currentPage,
            limit: pageSize,
            sortBy: sortColumn,
            order: sortDirection,
        };

        if (debouncedSearch?.trim()) {
            params.search = debouncedSearch.trim();
        }
        if (selectedCategory && selectedCategory !== 'All') {
            params.category = selectedCategory;
        }
        if (startDate) {
            params.startDate = startDate;
        }
        if (endDate) {
            params.endDate = endDate;
        }

        return params;
    }, [currentPage, pageSize, sortColumn, sortDirection, debouncedSearch, selectedCategory, startDate, endDate]);

    const adminPanelBackendPath = import.meta.env.VITE_BACKEND_URL;
    const tokenname = import.meta.env.VITE_AdminTOKEN_NAME;
    const token = localStorage.getItem(tokenname);
    const [response, setResponse] = useState(null);
    const [loading, setLoading] = useState(true);
    const [warningMessage, setWarningMessage] = useState('');

    useEffect(() => {
        const fetchAuditLogs = async () => {
            try {
                setLoading(true);
                const queryEntries = Object.entries(queryParams).filter(([, v]) => v !== undefined && v !== '');
                const queryString = new URLSearchParams(queryEntries).toString();
                const res = await fetch(`${adminPanelBackendPath}/System/GetAuditLogs?${queryString}`, {
                    method: 'GET',
                    headers: {
                        Authorization: `Bearer ${token}`,
                        'Content-Type': 'application/json',
                        'x-user': 'admin',
                    },
                });
                const data = await res.json();
                if (res.ok) {
                    setResponse(data);
                } else {
                    setWarningMessage(data?.message || translations.servererror);
                    setShowWarning(true);
                }
            } catch {
                setWarningMessage(translations.servererror);
                setShowWarning(true);
            } finally {
                setLoading(false);
            }
        };

        if (token) {
            fetchAuditLogs();
        }
    }, [queryParams, token, adminPanelBackendPath, translations]);

    const isServerPaginated = response && typeof response.totalRecords === 'number';

    const rawLogs = useMemo(() => {
        if (Array.isArray(response?.data)) return response.data;
        if (Array.isArray(response)) return response;
        return [];
    }, [response]);

    // Pass data back up to parent for raw exports if needed
    useEffect(() => {
        if (onLogsLoaded && typeof onLogsLoaded === 'function') {
            onLogsLoaded(rawLogs);
        }
    }, [rawLogs, onLogsLoaded]);

    const totalRecords = isServerPaginated ? response.totalRecords : rawLogs.length;
    const totalPages = isServerPaginated ? (response.totalPages || 1) : Math.ceil(totalRecords / pageSize) || 1;

    const visibleLogs = useMemo(() => {
        if (isServerPaginated) return rawLogs;
        return rawLogs.slice((currentPage - 1) * pageSize, currentPage * pageSize);
    }, [isServerPaginated, rawLogs, currentPage, pageSize]);

    const handleSort = (column) => {
        const direction = sortColumn === column && sortDirection === 'asc' ? 'desc' : 'asc';
        setSortColumn(column);
        setSortDirection(direction);
    };

    const renderSortIcon = (column) => {
        if (sortColumn !== column) return <UnfoldMore fontSize="small" />;
        return sortDirection === 'asc' ? <ArrowUpward fontSize="small" /> : <ArrowDownward fontSize="small" />;
    };

    const handleWarningClose = () => setShowWarning(false);
    const handleCloseAlert = () => setSuccessMessage('');

    const renderCategoryBadge = (category) => {
        const cat = String(category || 'System').toLowerCase();
        return <span className={`audit-cat-pill audit-cat-pill--${cat}`}>{getAuditCategoryLabel(category, translations)}</span>;
    };

    return (
        <>
            {showWarning && (
                <WarningModal
                    message={warningMessage || translations.servererror}
                    onClose={handleWarningClose}
                />
            )}
            {successMessage && <AlertMessage message={successMessage} onClose={handleCloseAlert} />}

            {loading ? (
                <TableSkeleton columns={6} rows={8} />
            ) : (
                <div className="tablediv">
                    <table className="auditlogstable">
                        <thead>
                            <tr>
                                <th onClick={() => handleSort('createdAt')}>
                                    {translations.createdAt} {renderSortIcon('createdAt')}
                                </th>
                                <th onClick={() => handleSort('action')}>
                                    {translations.action} {renderSortIcon('action')}
                                </th>
                                <th onClick={() => handleSort('category')}>
                                    {translations.Category} {renderSortIcon('category')}
                                </th>
                                <th>{translations.PerformedBy}</th>
                                <th>{translations.TargetResource}</th>
                                <th>{translations.action}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {visibleLogs.length > 0 ? (
                                visibleLogs.map((log) => {
                                    const formattedTime = log.createdAtFormatted || log.createdAt || '-';
                                    const relativeTime = log.createdAtRaw || log.createdAt ? moment(log.createdAtRaw || log.createdAt).fromNow() : '';

                                    return (
                                        <tr key={log._id || log.auditId}>
                                            {/* Created At */}
                                            <td>
                                                <Tooltip title={relativeTime} arrow placement="top">
                                                    <span>{formattedTime}</span>
                                                </Tooltip>
                                            </td>

                                            {/* Action */}
                                            <td>
                                                <span className="audit-action-pill">{log.action || '-'}</span>
                                            </td>

                                            {/* Category */}
                                            <td>{renderCategoryBadge(log.category)}</td>

                                            {/* Performed By */}
                                            <td>
                                                <div className="audit-admin-info">
                                                    <span className="audit-admin-name">{log.performedBy?.adminName || '-'}</span>
                                                    <span className="audit-admin-email">{log.performedBy?.adminEmail || '-'}</span>
                                                </div>
                                            </td>

                                            {/* Target Resource */}
                                            <td>
                                                <div className="audit-resource-info">
                                                    <span className="audit-resource-name">
                                                        {log.targetResource?.resourceName || log.targetResource?.resourceType || '-'}
                                                    </span>
                                                    {log.targetResource?.resourceType && (
                                                        <span className="audit-resource-type">({log.targetResource.resourceType})</span>
                                                    )}
                                                </div>
                                            </td>

                                            {/* Action Details */}
                                            <td>
                                                <button
                                                    type="button"
                                                    className="action-details-btn"
                                                    onClick={() => setSelectedLog(log)}
                                                    title={translations.viewDetails}
                                                >
                                                    <VisibilityOutlinedIcon fontSize="small" />
                                                    <span>{translations.details}</span>
                                                </button>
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

            {/* View Diff & Details Modal */}
            {selectedLog && (
                <AuditLogDetailModal
                    log={selectedLog}
                    onClose={() => setSelectedLog(null)}
                />
            )}
        </>
    );
};

export default GetAuditLogs;