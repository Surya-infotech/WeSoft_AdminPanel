import CloseIcon from '@mui/icons-material/Close';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import StorageIcon from '@mui/icons-material/Storage';
import CompareArrowsIcon from '@mui/icons-material/CompareArrows';
import DataObjectIcon from '@mui/icons-material/DataObject';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import moment from 'moment';
import { parseUserAgentString } from '../../../utils/deviceDetails';
import { getAuditCategoryLabel } from '../../../utils/auditCategoryHelpers';
import { useLanguage } from '../../../Context/LanguageContext';

const renderCategoryBadge = (category, translations) => {
    const cat = String(category || 'System').toLowerCase();
    return (
        <span className={`audit-cat-pill audit-category-pill audit-cat-pill--${cat} audit-category-pill--${cat}`}>
            {getAuditCategoryLabel(category, translations)}
        </span>
    );
};

const formatMetadataKey = (key, translations = {}) => {
    if (!key) return '-';
    const keyMap = {
        format: translations.exportFormat,
        recordCount: translations.totalrecords,
        recordcount: translations.totalrecords,
        fileName: translations.filename,
        filename: translations.filename,
        fileSize: translations.filesize,
        filesize: translations.filesize,
        exportType: translations.exporttype,
    };
    if (keyMap[key]) return keyMap[key];
    return key
        .replace(/([A-Z])/g, ' $1')
        .replace(/[_-]/g, ' ')
        .replace(/\b[a-z]/g, (c) => c.toUpperCase())
        .trim();
};

const renderMetadataValue = (key, value, translations = {}) => {
    if (value === null || value === undefined || value === '') return '-';

    const k = String(key).toLowerCase();

    if (k === 'format') {
        const valStr = String(value).toUpperCase();
        return <span className="audit-format-badge">{valStr}</span>;
    }

    if (k === 'filename' || k === 'file_name') {
        return (
            <span className="audit-filename-pill" title={String(value)}>
                {String(value)}
            </span>
        );
    }

    if (k === 'recordcount' || k === 'count' || k === 'totalrecords') {
        return <span className="font-semibold">{Number(value).toLocaleString()} {translations.records}</span>;
    }

    if (typeof value === 'object') {
        try {
            return <code className="audit-detail-code">{JSON.stringify(value)}</code>;
        } catch {
            return String(value);
        }
    }

    return String(value);
};

const getPropertyLabelMap = (translations = {}) => ({
    status: translations.status,
    planname: translations.planname,
    planName: translations.planname,
    plantype: translations.plantype,
    planType: translations.plantype,
    price: translations.price,
    duration: translations.duration,
    planaccess: translations.planaccess,
    planAccess: translations.planaccess,
    code: translations.couponcode,
    couponcode: translations.couponcode,
    couponname: translations.couponname,
    amount: translations.discountamount,
    couponamount: translations.discountamount,
    type: translations.discounttype,
    coupontype: translations.discounttype,
    gateway: translations.paymentgateway,
    razorpay_mode: translations.razorpaymode,
    razorpay_status: translations.razorpaystatus,
    razorpay_key_id: translations.razorpaykeyid,
    paypal_mode: translations.paypalmode,
    paypal_status: translations.paypalstatus,
    paypal_client_id: translations.paypalclientid,
    stripe_mode: translations.stripemode,
    stripe_status: translations.stripestatus,
    stripe_publishable_key: translations.stripepublishablekey,
});

const formatPropertyLabel = (key, translations = {}) => {
    if (!key) return '-';
    const map = getPropertyLabelMap(translations);
    if (map[key]) return map[key];
    return key
        .replace(/([A-Z])/g, ' $1')
        .replace(/[_-]/g, ' ')
        .replace(/\b[a-z]/g, (c) => c.toUpperCase())
        .trim();
};

const renderDiffValue = (key, val, role, translations) => {
    if (val === null || val === undefined || val === '') {
        return <span className="audit-diff-empty">-</span>;
    }

    const k = String(key).toLowerCase();

    // Boolean or status fields
    if (typeof val === 'boolean' || k === 'status' || k.endsWith('_status')) {
        const isActive = val === true || String(val).toLowerCase() === 'active' || String(val).toLowerCase() === 'true';
        return (
            <span className={`audit-diff-status-pill audit-diff-status-pill--${isActive ? 'active' : 'inactive'}`}>
                <span className="audit-diff-dot"></span>
                {isActive ? translations.active : translations.inactive}
            </span>
        );
    }

    // Price fields
    if (k === 'price') {
        const num = Number(val);
        const formatted = !Number.isNaN(num) ? `$${num}` : String(val);
        return <span className={`audit-diff-val-pill ${role}`}>{formatted}</span>;
    }

    // Amount / Discount fields
    if (k === 'amount' || k === 'couponamount') {
        return <span className={`audit-diff-val-pill ${role}`}>{String(val)}</span>;
    }

    // Code / Key fields
    if (k.includes('code') || k.includes('key') || k.includes('id')) {
        return <span className={`audit-diff-val-pill ${role} code`}>{String(val)}</span>;
    }

    // Objects / Arrays
    if (typeof val === 'object') {
        try {
            return <code className="audit-detail-code">{JSON.stringify(val)}</code>;
        } catch {
            return String(val);
        }
    }

    return <span className={`audit-diff-val-pill ${role}`}>{String(val)}</span>;
};

const renderStateChanges = (changes, logAction, logDesc, translations) => {
    if (!changes) return null;

    let before = changes.before;
    let after = changes.after;

    // Smart inference for status toggle if before was missing
    if ((!before || typeof before.status === 'undefined') && typeof after?.status === 'boolean') {
        const isStatusAction =
            String(logAction || '').toLowerCase().includes('status') ||
            String(logDesc || '').toLowerCase().includes('toggled status');
        if (isStatusAction) {
            before = { ...(before || {}), status: !after.status };
        }
    }

    const isBeforeObj = before && typeof before === 'object' && !Array.isArray(before);
    const isAfterObj = after && typeof after === 'object' && !Array.isArray(after);

    // If both/either are objects, render clean structured diff table
    if (isBeforeObj || isAfterObj) {
        const beforeKeys = isBeforeObj ? Object.keys(before) : [];
        const afterKeys = isAfterObj ? Object.keys(after) : [];
        const allKeys = Array.from(new Set([...beforeKeys, ...afterKeys]));

        if (allKeys.length === 0) {
            return <div className="audit-diff-empty-msg">{translations?.nopropertychanges}</div>;
        }

        return (
            <div className="audit-diff-table-container">
                <table className="audit-diff-table">
                    <thead>
                        <tr>
                            <th className="audit-diff-th-property">{translations?.property}</th>
                            <th className="audit-diff-th-before">
                                <span className="audit-diff-col-indicator before"></span>
                                {translations?.previousvalue}
                            </th>
                            <th className="audit-diff-th-arrow" aria-label={translations.changearrow}></th>
                            <th className="audit-diff-th-after">
                                <span className="audit-diff-col-indicator after"></span>
                                {translations?.newvalue}
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {allKeys.map((key) => {
                            const beforeVal = isBeforeObj ? before[key] : undefined;
                            const afterVal = isAfterObj ? after[key] : undefined;

                            return (
                                <tr key={key} className="audit-diff-row">
                                    <td className="audit-diff-td-property">
                                        <div className="audit-diff-prop-label">{formatPropertyLabel(key, translations)}</div>
                                    </td>
                                    <td className="audit-diff-td-before">
                                        {renderDiffValue(key, beforeVal, 'before', translations)}
                                    </td>
                                    <td className="audit-diff-td-arrow">
                                        <ArrowForwardIcon className="audit-diff-arrow-icon" fontSize="inherit" />
                                    </td>
                                    <td className="audit-diff-td-after">
                                        {renderDiffValue(key, afterVal, 'after', translations)}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        );
    }

    // Fallback if primitive values
    return (
        <div className="audit-diff-fallback">
            <div className="audit-diff-fallback-col before">
                <span className="audit-diff-fallback-label">{translations?.beforechange}</span>
                <span>{renderDiffValue('value', before, 'before', translations)}</span>
            </div>
            <ArrowForwardIcon className="audit-diff-arrow-icon" fontSize="inherit" />
            <div className="audit-diff-fallback-col after">
                <span className="audit-diff-fallback-label">{translations?.afterchange}</span>
                <span>{renderDiffValue('value', after, 'after', translations)}</span>
            </div>
        </div>
    );
};

const AuditLogDetailModal = ({ log, onClose }) => {
    const { translations } = useLanguage();
    if (!log) return null;

    const formattedDate = log.createdAtFormatted || log.createdAt || '-';
    const relativeTime = log.createdAtRaw || log.createdAt ? moment(log.createdAtRaw || log.createdAt).fromNow() : '';

    const hasChanges = log.changes && (log.changes.before || log.changes.after);
    const hasMetadata = log.metadata && Object.keys(log.metadata).length > 0;
    const browserInfo = parseUserAgentString(log.performedBy?.userAgent);

    return (
        <div className="audit-modal-backdrop" onClick={onClose}>
            <div className="audit-modal-container" onClick={(e) => e.stopPropagation()}>
                {/* Modal Header */}
                <div className="audit-modal-header">
                    <div className="audit-modal-title-group">
                        <div className="audit-modal-icon-badge">
                            <ShieldOutlinedIcon />
                        </div>
                        <div>
                            <div className="audit-modal-title-row">
                                <h5 className="audit-modal-title">{log.action || translations.auditevent}</h5>
                                {renderCategoryBadge(log.category, translations)}
                            </div>
                            <p className="audit-modal-subtitle">
                                {translations.auditrecord} #{log.auditId || '-'} &bull; {formattedDate} ({relativeTime})
                            </p>
                        </div>
                    </div>
                    <button className="audit-modal-close-btn" onClick={onClose} aria-label={translations.Close}>
                        <CloseIcon />
                    </button>
                </div>

                {/* Modal Body */}
                <div className="audit-modal-body">
                    {/* Description Alert Box */}
                    <div className="audit-description-box">
                        <p className="audit-description-text">{log.description || '-'}</p>
                    </div>

                    <div className="audit-modal-grid">
                        {/* Performed By Section */}
                        <div className="audit-card">
                            <div className="audit-card-header">
                                <PersonOutlineIcon fontSize="small" />
                                <span>{translations.PerformedBy}</span>
                            </div>
                            <div className="audit-card-body">
                                <div className="audit-detail-row">
                                    <span className="audit-detail-label">{translations.adminname}</span>
                                    <span className="audit-detail-value font-semibold">
                                        {log.performedBy?.adminName || '-'}
                                    </span>
                                </div>
                                <div className="audit-detail-row">
                                    <span className="audit-detail-label">{translations.emailaddress}</span>
                                    <span className="audit-detail-value">
                                        {log.performedBy?.adminEmail || '-'}
                                    </span>
                                </div>
                                <div className="audit-detail-row">
                                    <span className="audit-detail-label">{translations.ipaddress}</span>
                                    <span className="audit-detail-value code-font">
                                        {log.performedBy?.ipAddress || '-'}
                                    </span>
                                </div>
                                <div className="audit-detail-row">
                                    <span className="audit-detail-label">{translations.browserdetails}</span>
                                    <span className="audit-detail-value font-semibold" title={log.performedBy?.userAgent || ''}>
                                        {browserInfo.browserdetails || '-'}
                                    </span>
                                </div>
                                <div className="audit-detail-row">
                                    <span className="audit-detail-label">{translations.device}</span>
                                    <span className="audit-detail-value" title={log.performedBy?.userAgent || ''}>
                                        {browserInfo.device || '-'}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Target Resource Section */}
                        <div className="audit-card">
                            <div className="audit-card-header">
                                <StorageIcon fontSize="small" />
                                <span>{translations.TargetResource}</span>
                            </div>
                            <div className="audit-card-body">
                                <div className="audit-detail-row">
                                    <span className="audit-detail-label">{translations.resourcetype}</span>
                                    <span className="audit-detail-value">
                                        {log.targetResource?.resourceType || '-'}
                                    </span>
                                </div>
                                <div className="audit-detail-row">
                                    <span className="audit-detail-label">{translations.resourcename}</span>
                                    <span className="audit-detail-value font-semibold">
                                        {log.targetResource?.resourceName || '-'}
                                    </span>
                                </div>
                                <div className="audit-detail-row">
                                    <span className="audit-detail-label">{translations.resourceid}</span>
                                    <span className="audit-detail-value code-font">
                                        {log.targetResource?.resourceId != null && String(log.targetResource.resourceId).trim() !== '' ? String(log.targetResource.resourceId) : '-'}
                                    </span>
                                </div>
                                <div className="audit-detail-row">
                                    <span className="audit-detail-label">{translations.executionstatus}</span>
                                    <span className={`audit-status-tag ${log.status === 'failed' ? 'failed' : 'success'}`}>
                                        {log.status === 'failed' ? translations.failed : translations.success}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Metadata Section if present */}
                    {hasMetadata && (
                        <div className="audit-card mt-3">
                            <div className="audit-card-header">
                                <DataObjectIcon fontSize="small" />
                                <span>{translations.operationmetadata}</span>
                            </div>
                            <div className="audit-card-body">
                                <div className="audit-metadata-grid">
                                    {Object.entries(log.metadata).map(([key, value]) => (
                                        <div key={key} className="audit-detail-row">
                                            <span className="audit-detail-label">{formatMetadataKey(key, translations)}</span>
                                            <span className="audit-detail-value">{renderMetadataValue(key, value, translations)}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* State Changes / Visual Diff Section */}
                    {hasChanges && (
                        <div className="audit-card mt-3">
                            <div className="audit-card-header">
                                <CompareArrowsIcon fontSize="small" />
                                <span>{translations.statechanges}</span>
                            </div>
                            <div className="audit-card-body p-0">
                                {renderStateChanges(log.changes, log.action, log.description, translations)}
                            </div>
                        </div>
                    )}
                </div>

                {/* Modal Footer */}
                <div className="audit-modal-footer">
                    <button type="button" className="audit-btn-secondary" onClick={onClose}>
                        {translations.Close}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default AuditLogDetailModal;