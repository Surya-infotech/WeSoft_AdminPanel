import { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import StorefrontIcon from '@mui/icons-material/Storefront';
import LanguageIcon from '@mui/icons-material/Language';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import SecurityIcon from '@mui/icons-material/Security';
import RefreshIcon from '@mui/icons-material/Refresh';
import LaunchIcon from '@mui/icons-material/Launch';
import FiberManualRecordIcon from '@mui/icons-material/FiberManualRecord';
import CircularProgress from '@mui/material/CircularProgress';
import ArrowUpward from '@mui/icons-material/ArrowUpward';
import ArrowDownward from '@mui/icons-material/ArrowDownward';
import UnfoldMore from '@mui/icons-material/UnfoldMore';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import MailOutlineIcon from '@mui/icons-material/MailOutline';
import TableSkeleton from '../../../Pages/Custom/TableSkeleton';
import CustomSwitch from '../../../Pages/Custom/CustomSwitch';
import EditButton from '../../../Pages/Custom/EditButton';
import Pagination from '../../../Pages/Custom/Pagination';
import SearchInput from '../../../Pages/Custom/SearchInput';
import { useAuth } from '../../../Middleware/Auth';
import { useLanguage } from '../../../Context/LanguageContext';
import CheckToken from '../../../utils/CheckToken';
import HandleUnauthorized from '../../../utils/HandleUnauthorized';
import { formatPlanPrice } from '../../../utils/CurrencyFormatter';
import { formatDuration } from '../../../utils/DurationFormatter';
import { getLifecycleStages, getLifecycleStageLabel } from '../../../utils/lifecycleStageHelpers';
import profilePlaceholder from '../../../assets/profile-placeholder.png';

const GetBusinessDetail = ({ id, onNameLoaded, onError, onSuccess }) => {
    const navigate = useNavigate();
    const { logoutUser } = useAuth();
    const { translations } = useLanguage();
    const lifecycleStages = useMemo(() => getLifecycleStages(translations), [translations]);
    const adminPanelBackendPath = import.meta.env.VITE_BACKEND_URL;
    const tokenname = import.meta.env.VITE_AdminTOKEN_NAME;
    const token = localStorage.getItem(tokenname);
    const websiteDomain = (import.meta.env.VITE_WEBSITE_DOMAIN || '').replace(/^\.+/, '');

    const [loading, setLoading] = useState(true);
    const [data, setData] = useState(null);
    const [impersonating, setImpersonating] = useState(false);
    const [confirmImpersonateOpen, setConfirmImpersonateOpen] = useState(false);
    const [checkingSsl, setCheckingSsl] = useState(false);
    const [lifecycleModalOpen, setLifecycleModalOpen] = useState(false);
    const [selectedStage, setSelectedStage] = useState('Active');
    const [savingLifecycle, setSavingLifecycle] = useState(false);
    const [statusToggling, setStatusToggling] = useState(false);

    // Branches Table state
    const [branchPage, setBranchPage] = useState(1);
    const [branchPageSize, setBranchPageSize] = useState(10);
    const [branchSearch, setBranchSearch] = useState('');
    const [branchSortColumn, setBranchSortColumn] = useState('branchname');
    const [branchSortDirection, setBranchSortDirection] = useState('asc');

    // Audit Logs Table state
    const [auditPage, setAuditPage] = useState(1);
    const [auditPageSize, setAuditPageSize] = useState(10);
    const [auditSearch, setAuditSearch] = useState('');
    const [auditSortColumn, setAuditSortColumn] = useState('createdAt');
    const [auditSortDirection, setAuditSortDirection] = useState('desc');

    const branches = data?.branches || [];
    const recentAuditLogs = data?.recentAuditLogs || [];

    // Filter & sort branches
    const filteredBranches = useMemo(() => {
        let result = Array.isArray(branches) ? [...branches] : [];
        if (branchSearch?.trim()) {
            const query = branchSearch.trim().toLowerCase();
            result = result.filter((b) => {
                const name = (b.branchname || '').toLowerCase();
                const phone = (b.phone || '').toLowerCase();
                const city = (b.cityname || '').toLowerCase();
                const status = (b.operationalStatus?.status || (b.operationalStatus?.isLive ? 'live pos active' : 'offline')).toLowerCase();
                const station = (b.operationalStatus?.activeShift?.posstationname || '').toLowerCase();
                return name.includes(query) || phone.includes(query) || city.includes(query) || status.includes(query) || station.includes(query);
            });
        }
        if (branchSortColumn) {
            result.sort((a, b) => {
                let valA = '';
                let valB = '';
                if (branchSortColumn === 'branchname') {
                    valA = a.branchname || '';
                    valB = b.branchname || '';
                } else if (branchSortColumn === 'operationalStatus') {
                    valA = a.operationalStatus?.isLive ? 'Live POS Active' : (a.operationalStatus?.status || 'Offline');
                    valB = b.operationalStatus?.isLive ? 'Live POS Active' : (b.operationalStatus?.status || 'Offline');
                } else if (branchSortColumn === 'phone') {
                    valA = a.phone || '';
                    valB = b.phone || '';
                } else if (branchSortColumn === 'city') {
                    valA = a.cityname || '';
                    valB = b.cityname || '';
                }
                const cmp = valA.localeCompare(valB, undefined, { numeric: true, sensitivity: 'base' });
                return branchSortDirection === 'asc' ? cmp : -cmp;
            });
        }
        return result;
    }, [branches, branchSearch, branchSortColumn, branchSortDirection]);

    const paginatedBranches = useMemo(() => {
        const startIndex = (branchPage - 1) * branchPageSize;
        return filteredBranches.slice(startIndex, startIndex + branchPageSize);
    }, [filteredBranches, branchPage, branchPageSize]);

    const branchTotalPages = Math.ceil(filteredBranches.length / branchPageSize) || 1;

    const handleSortBranches = (column) => {
        const isSame = branchSortColumn === column;
        const nextDir = isSame && branchSortDirection === 'asc' ? 'desc' : 'asc';
        setBranchSortColumn(column);
        setBranchSortDirection(nextDir);
        setBranchPage(1);
    };

    // Filter & sort audit logs
    const filteredAuditLogs = useMemo(() => {
        let result = Array.isArray(recentAuditLogs) ? [...recentAuditLogs] : [];
        if (auditSearch?.trim()) {
            const query = auditSearch.trim().toLowerCase();
            result = result.filter((log) => {
                const action = (log.action || '').toLowerCase();
                const desc = (log.description || '').toLowerCase();
                const actor = (log.performedBy?.adminName || '').toLowerCase();
                const email = (log.performedBy?.adminEmail || '').toLowerCase();
                return action.includes(query) || desc.includes(query) || actor.includes(query) || email.includes(query);
            });
        }
        if (auditSortColumn) {
            result.sort((a, b) => {
                if (auditSortColumn === 'action') {
                    const valA = a.action || '';
                    const valB = b.action || '';
                    const cmp = valA.localeCompare(valB);
                    return auditSortDirection === 'asc' ? cmp : -cmp;
                } else if (auditSortColumn === 'description') {
                    const valA = a.description || '';
                    const valB = b.description || '';
                    const cmp = valA.localeCompare(valB);
                    return auditSortDirection === 'asc' ? cmp : -cmp;
                } else if (auditSortColumn === 'performedBy') {
                    const valA = a.performedBy?.adminName || '';
                    const valB = b.performedBy?.adminName || '';
                    const cmp = valA.localeCompare(valB);
                    return auditSortDirection === 'asc' ? cmp : -cmp;
                } else if (auditSortColumn === 'createdAt') {
                    const timeA = new Date(a.createdAt || 0).getTime();
                    const timeB = new Date(b.createdAt || 0).getTime();
                    return auditSortDirection === 'asc' ? timeA - timeB : timeB - timeA;
                }
                return 0;
            });
        }
        return result;
    }, [recentAuditLogs, auditSearch, auditSortColumn, auditSortDirection]);

    const paginatedAuditLogs = useMemo(() => {
        const startIndex = (auditPage - 1) * auditPageSize;
        return filteredAuditLogs.slice(startIndex, startIndex + auditPageSize);
    }, [filteredAuditLogs, auditPage, auditPageSize]);

    const auditTotalPages = Math.ceil(filteredAuditLogs.length / auditPageSize) || 1;

    const handleSortAudit = (column) => {
        const isSame = auditSortColumn === column;
        const nextDir = isSame && auditSortDirection === 'asc' ? 'desc' : 'asc';
        setAuditSortColumn(column);
        setAuditSortDirection(nextDir);
        setAuditPage(1);
    };

    const renderSortIcon = (currentCol, currentDir, colName) => {
        if (currentCol !== colName) return <UnfoldMore fontSize="small" className="sort-icon-neutral" />;
        return currentDir === 'asc' ? (
            <ArrowUpward fontSize="small" className="sort-icon-active" />
        ) : (
            <ArrowDownward fontSize="small" className="sort-icon-active" />
        );
    };

    // Keep stable refs to callback props to prevent unnecessary effect re-executions
    const onNameLoadedRef = useRef(onNameLoaded);
    onNameLoadedRef.current = onNameLoaded;
    const onErrorRef = useRef(onError);
    onErrorRef.current = onError;
    const onSuccessRef = useRef(onSuccess);
    onSuccessRef.current = onSuccess;

    const fetchDetail = useCallback(async () => {
        if (!id) return;
        if (!CheckToken(token, logoutUser, navigate)) return;
        try {
            setLoading(true);
            const response = await fetch(`${adminPanelBackendPath}/Main/GetBusinessDetail360/${id}`, {
                method: 'GET',
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json',
                    'x-user': 'admin',
                },
            });
            const resData = await response.json();
            if (HandleUnauthorized(resData, logoutUser, navigate)) return;

            if (response.ok && resData.success) {
                setData(resData);
                setSelectedStage(resData.business?.lifecycleStage || 'Active');
                if (resData.business?.businessname) {
                    onNameLoadedRef.current?.(resData.business.businessname);
                }
            } else {
                onErrorRef.current?.(resData.message || translations.servererror);
            }
        } catch {
            onErrorRef.current?.(translations.servererror);
        } finally {
            setLoading(false);
        }
    }, [id, token, logoutUser, navigate, adminPanelBackendPath, translations]);

    useEffect(() => {
        fetchDetail();
    }, [fetchDetail]);

    // Re-check SSL and domain health
    const handleRecheckDomain = async () => {
        if (!CheckToken(token, logoutUser, navigate)) return;
        try {
            setCheckingSsl(true);
            const response = await fetch(`${adminPanelBackendPath}/Main/CheckDomainSSL/${id}`, {
                method: 'GET',
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json',
                    'x-user': 'admin',
                },
            });
            const resData = await response.json();
            if (HandleUnauthorized(resData, logoutUser, navigate)) return;

            if (response.ok && resData.health) {
                setData((prev) => (prev ? { ...prev, domainHealth: resData.health } : prev));
                onSuccessRef.current?.(translations.domainchecked);
            }
        } catch {
            onErrorRef.current?.(translations.servererror);
        } finally {
            setCheckingSsl(false);
        }
    };

    // Tenant Impersonation (Login as Tenant)
    const handleImpersonate = () => {
        if (!data?.owner?._id) return;
        if (!CheckToken(token, logoutUser, navigate)) return;
        setConfirmImpersonateOpen(true);
    };

    const handleConfirmImpersonate = async () => {
        if (!data?.owner?._id) return;
        if (!CheckToken(token, logoutUser, navigate)) return;

        try {
            setImpersonating(true);
            const response = await fetch(`${adminPanelBackendPath}/Users/ImpersonateOwner/${data.owner._id}`, {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json',
                    'x-user': 'admin',
                },
            });
            const resData = await response.json();
            if (HandleUnauthorized(resData, logoutUser, navigate)) {
                setConfirmImpersonateOpen(false);
                return;
            }

            const redirectUrl = resData?.redirectUrl;
            if (response.ok && redirectUrl) {
                window.open(redirectUrl, '_blank', 'noopener,noreferrer');
                onSuccessRef.current?.(`${translations.impersonationsessioncreated}: ${data.business?.businessname}`);
                setConfirmImpersonateOpen(false);
            } else {
                setConfirmImpersonateOpen(false);
                onErrorRef.current?.(resData?.message || translations.servererror);
            }
        } catch {
            setConfirmImpersonateOpen(false);
            onErrorRef.current?.(translations.servererror);
        } finally {
            setImpersonating(false);
        }
    };

    // Toggle active status
    const handleToggleStatus = async () => {
        if (!data?.business?._id) return;
        if (!CheckToken(token, logoutUser, navigate)) return;

        try {
            setStatusToggling(true);
            const newStatus = !data.business.status;
            const newLifecycle = newStatus ? 'Active' : 'Suspended';
            const response = await fetch(`${adminPanelBackendPath}/Main/UpdateBusinessLifecycle/${data.business._id}`, {
                method: 'PUT',
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json',
                    'x-user': 'admin',
                },
                body: JSON.stringify({ lifecycleStage: newLifecycle }),
            });
            const resData = await response.json();
            if (HandleUnauthorized(resData, logoutUser, navigate)) return;

            if (response.ok) {
                setData((prev) => prev ? {
                    ...prev,
                    business: {
                        ...prev.business,
                        status: newStatus,
                        lifecycleStage: newLifecycle,
                    }
                } : prev);
                setSelectedStage(newLifecycle);
                onSuccessRef.current?.(newStatus ? translations.restaurantactivated : translations.restaurantsuspended);
            } else {
                onErrorRef.current?.(resData.message || translations.servererror);
            }
        } catch {
            onErrorRef.current?.(translations.servererror);
        } finally {
            setStatusToggling(false);
        }
    };

    // Save Lifecycle stage change
    const handleSaveLifecycle = async () => {
        if (!data?.business?._id) return;
        if (!CheckToken(token, logoutUser, navigate)) return;

        try {
            setSavingLifecycle(true);
            const response = await fetch(`${adminPanelBackendPath}/Main/UpdateBusinessLifecycle/${data.business._id}`, {
                method: 'PUT',
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json',
                    'x-user': 'admin',
                },
                body: JSON.stringify({ lifecycleStage: selectedStage }),
            });
            const resData = await response.json();
            if (HandleUnauthorized(resData, logoutUser, navigate)) return;

            if (response.ok) {
                setData((prev) => prev ? {
                    ...prev,
                    business: {
                        ...prev.business,
                        lifecycleStage: selectedStage,
                        status: resData.status !== undefined ? resData.status : prev.business.status,
                    }
                } : prev);
                setLifecycleModalOpen(false);
                onSuccessRef.current?.(translations.lifecycleupdated);
            } else {
                onErrorRef.current?.(resData.message || translations.servererror);
            }
        } catch {
            onErrorRef.current?.(translations.servererror);
        } finally {
            setSavingLifecycle(false);
        }
    };

    if (loading) {
        return (
            <div className="businessdetail-loading">
                <TableSkeleton columns={4} rows={10} />
            </div>
        );
    }

    if (!data?.business) {
        return (
            <div className="businessdetail-not-found">
                <StorefrontIcon sx={{ fontSize: 64, color: 'var(--text-secondary)' }} />
                <h5>{translations.restaurantnotfound}</h5>
                <button type="button" className="btn btn-primary" onClick={() => navigate('/Home/Business')}>
                    {translations.backtobusinesses}
                </button>
            </div>
        );
    }

    const { business, owner, subscription, metrics, onboarding, resourceUsage, domainHealth, currency, systemCurrency } = data;

    const websiteUrl = business.subdomain && websiteDomain
        ? `https://${business.subdomain}.${websiteDomain}`
        : '';
    const websiteDisplayText = business.subdomain && websiteDomain
        ? `${business.subdomain}.${websiteDomain}`
        : business.subdomain || '—';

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

    return (
        <div className="businessdetail-content">
            {/* 1. Header Profile Banner Card */}
            <div className="businessdetail-header-card">
                <div className="header-card-left">
                    <img
                        src={business.imageUrl || profilePlaceholder}
                        alt={business.businessname || ''}
                        className="business-avatar-lg"
                    />
                    <div className="header-info">
                        <div className="title-row">
                            <h4 className="business-title">{business.businessname}</h4>
                            <span className={`lifecycle-stage-pill ${getStageBadgeClass(business.lifecycleStage)}`}>
                                {getLifecycleStageLabel(business.lifecycleStage || 'Active', translations)}
                            </span>
                            <EditButton onClick={() => setLifecycleModalOpen(true)} />
                        </div>
                        <div className="meta-row">
                            <span className="owner-meta" title={translations.Owner}>
                                <PersonOutlineIcon fontSize="small" />
                                <span>{business.ownername || `${owner?.ownerfirstname || ''} ${owner?.ownerlastname || ''}`.trim() || '—'}</span>
                            </span>
                            {business.email && (
                                <span className="email-meta" title={translations.Email}>
                                    <MailOutlineIcon fontSize="small" />
                                    <span>{business.email}</span>
                                </span>
                            )}
                            {websiteUrl && (
                                <a
                                    href={websiteUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="website-meta-link"
                                >
                                    <LanguageIcon fontSize="small" />
                                    <span>{websiteDisplayText}</span>
                                    <OpenInNewIcon fontSize="inherit" />
                                </a>
                            )}
                        </div>
                    </div>
                </div>

                <div className="header-card-right">
                    <div className="status-toggle-wrap">
                        <CustomSwitch
                            checked={Boolean(business.status)}
                            onChange={handleToggleStatus}
                            disabled={statusToggling}
                        />
                    </div>
                    <button
                        type="button"
                        className="btn-impersonate-tenant"
                        onClick={handleImpersonate}
                        disabled={impersonating || !business.status}
                        title={translations.loginastenant}
                    >
                        {impersonating ? (
                            <CircularProgress size={16} color="inherit" />
                        ) : (
                            <LaunchIcon fontSize="small" />
                        )}
                        <span>{translations.loginastenant}</span>
                    </button>
                </div>
            </div>

            {/* 2. Top Metric KPI Grid (4 High-Value Cards) */}
            <div className="businessdetail-kpi-grid">
                {/* KPI 1: Active Subscription */}
                <div className="kpi-card">
                    <div className="kpi-card-header">
                        <span className="kpi-label">{translations.ActiveSubscription}</span>
                        {subscription?.renewalStatus && (
                            <span className={`kpi-tag ${subscription.isExpiringSoon ? 'tag-warning' : 'tag-active'}`}>
                                {subscription.renewalStatus}
                            </span>
                        )}
                    </div>
                    <div className="kpi-main-val">{subscription?.planname || translations.freetrialplan}</div>
                    <div className="kpi-sub-text">
                        {subscription ? (
                            <>
                                <span>{formatDuration(subscription.durationvalue, subscription.duration, translations)} ({subscription.price ? formatPlanPrice(subscription.price, systemCurrency || currency) : translations.Free})</span>
                                {subscription.daysRemaining !== undefined && (
                                    <span className="countdown-pill">
                                        {subscription.daysRemaining > 0
                                            ? `${subscription.daysRemaining} ${translations.daysremaining}`
                                            : translations.planrenewaldue}
                                    </span>
                                )}
                            </>
                        ) : (
                            <span>{translations.standardsandbox}</span>
                        )}
                    </div>
                </div>

                {/* KPI 2: Outlets & POS Stations */}
                <div className="kpi-card">
                    <div className="kpi-card-header">
                        <span className="kpi-label">{translations.outletsandpos}</span>
                        <span className="kpi-tag tag-info">{branches.length} {translations.outlets}</span>
                    </div>
                    <div className="kpi-main-val">{branches.length} <span className="val-unit">{translations.Branches}</span></div>
                    <div className="kpi-sub-text">
                        <span>{metrics?.totalPosStations || 0} {translations.registeredposterminals}</span>
                    </div>
                </div>

                {/* KPI 3: Staff & Customers */}
                <div className="kpi-card">
                    <div className="kpi-card-header">
                        <span className="kpi-label">{translations.staffandcustomers}</span>
                        <span className="kpi-tag tag-purple">{metrics?.totalEmployees || 0} {translations.staff}</span>
                    </div>
                    <div className="kpi-main-val">{metrics?.totalCustomers || 0} <span className="val-unit">{translations.customers}</span></div>
                    <div className="kpi-sub-text">
                        <span>{metrics?.totalEmployees || 0} {translations.activestaffheadcount}</span>
                    </div>
                </div>
            </div>

            {/* 3. Two-Column Middle Section: Onboarding Tracker & Resource Quotas */}
            <div className="businessdetail-split-grid">
                {/* Left: Tenant Onboarding Progress Tracker */}
                <div className="detail-panel-card onboarding-panel">
                    <div className="panel-header">
                        <div className="panel-title-wrap">
                            <h6 className="panel-title">{translations.onboardingprogress}</h6>
                            <span className="panel-subtitle">{translations.keymilestones}</span>
                        </div>
                        <span className="onboarding-percent-badge">{onboarding?.percentage || 0}% {translations.completed}</span>
                    </div>
                    <div className="onboarding-progress-bar-wrap">
                        <div
                            className="onboarding-progress-bar-fill"
                            style={{ width: `${onboarding?.percentage || 0}%` }}
                        />
                    </div>
                    <div className="onboarding-checklist">
                        {(onboarding?.steps || []).map((step) => (
                            <div key={step.key} className={`checklist-item ${step.completed ? 'completed' : 'pending'}`}>
                                <div className="checklist-icon">
                                    {step.completed ? (
                                        <CheckCircleIcon className="icon-completed" />
                                    ) : (
                                        <RadioButtonUncheckedIcon className="icon-pending" />
                                    )}
                                </div>
                                <div className="checklist-text">
                                    <span className="step-label">{step.label}</span>
                                    <span className="step-desc">{step.description}</span>
                                </div>
                                <span className={`step-status-tag ${step.completed ? 'tag-done' : 'tag-wait'}`}>
                                    {step.completed ? translations.completed : translations.pending}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Right: Storage & Resource Quota Meter */}
                <div className="detail-panel-card resource-panel">
                    <div className="panel-header">
                        <div className="panel-title-wrap">
                            <h6 className="panel-title">{translations.resourceusage}</h6>
                            <span className="panel-subtitle">{translations.planlimitsconsumption}</span>
                        </div>
                        <span className="quota-tier-badge">{subscription?.planname || translations.freetrialplan}</span>
                    </div>

                    <div className="quota-meter-list">
                        {/* Branches Meter */}
                        <div className="quota-item">
                            <div className="quota-info-row">
                                <span className="quota-name">{translations.branchesoutlets}</span>
                                <span className="quota-numbers">
                                    <strong>{resourceUsage?.branches?.used || 0}</strong> / {resourceUsage?.branches?.limit || 5}
                                </span>
                            </div>
                            <div className="quota-bar-track">
                                <div
                                    className={`quota-bar-fill ${(resourceUsage?.branches?.percentage || 0) >= 90 ? 'bar-danger' : 'bar-normal'}`}
                                    style={{ width: `${resourceUsage?.branches?.percentage || 0}%` }}
                                />
                            </div>
                        </div>

                        {/* Menus Meter */}
                        <div className="quota-item">
                            <div className="quota-info-row">
                                <span className="quota-name">{translations.menusandcatalogs}</span>
                                <span className="quota-numbers">
                                    <strong>{resourceUsage?.menus?.used || 0}</strong> / {resourceUsage?.menus?.limit || 10}
                                </span>
                            </div>
                            <div className="quota-bar-track">
                                <div
                                    className="quota-bar-fill"
                                    style={{ width: `${resourceUsage?.menus?.percentage || 0}%` }}
                                />
                            </div>
                        </div>

                        {/* Items Meter */}
                        <div className="quota-item">
                            <div className="quota-info-row">
                                <span className="quota-name">{translations.foodmenuitems}</span>
                                <span className="quota-numbers">
                                    <strong>{resourceUsage?.items?.used || 0}</strong> / {resourceUsage?.items?.limit || 100}
                                </span>
                            </div>
                            <div className="quota-bar-track">
                                <div
                                    className="quota-bar-fill"
                                    style={{ width: `${resourceUsage?.items?.percentage || 0}%` }}
                                />
                            </div>
                        </div>

                        {/* Orders Meter */}
                        <div className="quota-item">
                            <div className="quota-info-row">
                                <span className="quota-name">{translations.monthlyordervolume}</span>
                                <span className="quota-numbers">
                                    <strong>{resourceUsage?.orders?.used || 0}</strong> / {resourceUsage?.orders?.limit || 1000}
                                </span>
                            </div>
                            <div className="quota-bar-track">
                                <div
                                    className="quota-bar-fill"
                                    style={{ width: `${resourceUsage?.orders?.percentage || 0}%` }}
                                />
                            </div>
                        </div>
                    </div>

                    {/* Custom Domain & SSL Health Checker Widget */}
                    <div className="domain-health-widget">
                        <div className="domain-widget-top">
                            <div className="domain-widget-title">
                                <SecurityIcon className="ssl-shield-icon" />
                                <div>
                                    <span className="domain-widget-heading">{translations.customdomainsslhealth}</span>
                                    <span className="domain-widget-host">{domainHealth?.hostname || websiteDisplayText}</span>
                                </div>
                            </div>
                            <button
                                type="button"
                                className="btn-recheck-ssl"
                                onClick={handleRecheckDomain}
                                disabled={checkingSsl}
                                title={translations.rechecksslcert}
                            >
                                {checkingSsl ? (
                                    <CircularProgress size={14} color="inherit" />
                                ) : (
                                    <RefreshIcon fontSize="small" />
                                )}
                                <span>{translations.recheck}</span>
                            </button>
                        </div>
                        <div className="domain-pills-row">
                            <span className="domain-pill pill-dns">
                                <span className="dot dot-green" />
                                {domainHealth?.dnsStatus || translations.dnsactive}
                            </span>
                            <span className="domain-pill pill-ssl">
                                <span className="dot dot-emerald" />
                                {domainHealth?.sslStatus || translations.validssl}
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            {/* 4. Linked Outlets & Live POS Operational Status Table */}
            <div className="detail-panel-card table-panel">
                <div className="panel-header">
                    <div className="panel-title-wrap">
                        <h6 className="panel-title">{translations.Branches}</h6>
                        <span className="panel-subtitle">{translations.branchoperations}</span>
                    </div>
                    <div className="panel-search-wrap">
                        <SearchInput
                            placeholder={translations.search}
                            value={branchSearch}
                            onChange={(e) => {
                                setBranchSearch(e.target.value);
                                setBranchPage(1);
                            }}
                        />
                    </div>
                </div>
                <div className="tablediv">
                    <table className="businesstable">
                        <thead>
                            <tr>
                                <th onClick={() => handleSortBranches('branchname')}>
                                    {translations.Branches} {renderSortIcon(branchSortColumn, branchSortDirection, 'branchname')}
                                </th>
                                <th onClick={() => handleSortBranches('operationalStatus')}>
                                    {translations.operationalStatus} {renderSortIcon(branchSortColumn, branchSortDirection, 'operationalStatus')}
                                </th>
                                <th>{translations.activeshiftstation}</th>
                                <th onClick={() => handleSortBranches('phone')}>
                                    {translations.Phone} {renderSortIcon(branchSortColumn, branchSortDirection, 'phone')}
                                </th>
                                <th onClick={() => handleSortBranches('city')}>
                                    {translations.City} {renderSortIcon(branchSortColumn, branchSortDirection, 'city')}
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {paginatedBranches.length > 0 ? (
                                paginatedBranches.map((b) => {
                                    const op = b.operationalStatus || {};
                                    return (
                                        <tr key={b._id || b.branchid}>
                                            <td>
                                                <div className="branch-cell-wrap">
                                                    <img
                                                        src={b.imageUrl || profilePlaceholder}
                                                        alt={b.branchname || ''}
                                                        className="branch-mini-img"
                                                    />
                                                    <span className="branch-name-text">{b.branchname}</span>
                                                </div>
                                            </td>
                                            <td>
                                                {op.isLive ? (
                                                    <span className="live-status-pill pill-live">
                                                        <FiberManualRecordIcon className="pulsing-live-dot" />
                                                        {translations.liveposactive}
                                                    </span>
                                                ) : op.status === 'Shift Closed' ? (
                                                    <span className="live-status-pill pill-closed">
                                                        <FiberManualRecordIcon className="static-closed-dot" />
                                                        {translations.shiftclosed}
                                                    </span>
                                                ) : (
                                                    <span className="live-status-pill pill-offline">
                                                        <FiberManualRecordIcon className="static-offline-dot" />
                                                        {translations.offline}
                                                    </span>
                                                )}
                                            </td>
                                            <td>
                                                {op.activeShift ? (
                                                    <div className="shift-info-cell">
                                                        <span className="station-name">{op.activeShift.posstationname} ({translations.shift} #{op.activeShift.shiftNo})</span>
                                                        <span className="opened-by">{translations.by} {op.activeShift.openedByEmployeeName}</span>
                                                    </div>
                                                ) : op.lastOrderAt ? (
                                                    <span className="last-order-time">{translations.lastorder} {new Date(op.lastOrderAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                                ) : (
                                                    <span className="no-shift-text">—</span>
                                                )}
                                            </td>
                                            <td>{b.phone || '—'}</td>
                                            <td>{b.cityname || '—'}</td>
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
                <Pagination
                    currentPage={branchPage}
                    totalPages={branchTotalPages}
                    onPageChange={(page) => setBranchPage(page)}
                    pageSizeOptions={[5, 10, 15, 20, 50]}
                    selectedPageSize={branchPageSize}
                    onPageSizeChange={(size) => {
                        setBranchPageSize(size);
                        setBranchPage(1);
                    }}
                    totalRecords={filteredBranches.length}
                />
            </div>

            {/* 5. Tenant Administrative Audit Trail Table */}
            <div className="detail-panel-card table-panel">
                <div className="panel-header">
                    <div className="panel-title-wrap">
                        <h6 className="panel-title">{translations.AuditLogs}</h6>
                        <span className="panel-subtitle">{translations.tenantrecentevents}</span>
                    </div>
                    <div className="panel-search-wrap">
                        <SearchInput
                            placeholder={translations.search}
                            value={auditSearch}
                            onChange={(e) => {
                                setAuditSearch(e.target.value);
                                setAuditPage(1);
                            }}
                        />
                    </div>
                </div>
                <div className="tablediv">
                    <table className="businesstable">
                        <thead>
                            <tr>
                                <th onClick={() => handleSortAudit('action')}>
                                    {translations.action} {renderSortIcon(auditSortColumn, auditSortDirection, 'action')}
                                </th>
                                <th onClick={() => handleSortAudit('description')}>
                                    {translations.Description} {renderSortIcon(auditSortColumn, auditSortDirection, 'description')}
                                </th>
                                <th onClick={() => handleSortAudit('performedBy')}>
                                    {translations.PerformedBy} {renderSortIcon(auditSortColumn, auditSortDirection, 'performedBy')}
                                </th>
                                <th onClick={() => handleSortAudit('createdAt')}>
                                    {translations.date} {renderSortIcon(auditSortColumn, auditSortDirection, 'createdAt')}
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {paginatedAuditLogs.length > 0 ? (
                                paginatedAuditLogs.map((log) => (
                                    <tr key={log._id || log.auditId}>
                                        <td>
                                            <span className="audit-action-tag">
                                                {log.action}
                                            </span>
                                        </td>
                                        <td>{log.description}</td>
                                        <td>
                                            <div className="actor-cell">
                                                <span className="actor-name">{log.performedBy?.adminName || translations.superadmin}</span>
                                                <span className="actor-email">{log.performedBy?.adminEmail || ''}</span>
                                            </div>
                                        </td>
                                        <td>
                                            <span className="audit-time-text">
                                                {log.createdAtFormatted || (log.createdAt ? new Date(log.createdAt).toLocaleString() : '—')}
                                            </span>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="4">{translations.nodatafound}</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
                <Pagination
                    currentPage={auditPage}
                    totalPages={auditTotalPages}
                    onPageChange={(page) => setAuditPage(page)}
                    pageSizeOptions={[5, 10, 15, 20, 50]}
                    selectedPageSize={auditPageSize}
                    onPageSizeChange={(size) => {
                        setAuditPageSize(size);
                        setAuditPage(1);
                    }}
                    totalRecords={filteredAuditLogs.length}
                />
            </div>

            {/* Lifecycle Stage Selection Modal */}
            {lifecycleModalOpen && (
                <div className="modal fade show custom-lifecycle-modal" style={{ display: 'block' }} tabIndex="-1" role="dialog" aria-modal="true">
                    <div className="modal-backdrop-dark" onClick={() => !savingLifecycle && setLifecycleModalOpen(false)} />
                    <div className="modal-dialog modal-dialog-centered">
                        <div className="modal-content">
                            <div className="modal-header">
                                <h5 className="modal-title">{translations.changelifecyclestage}</h5>
                                <button
                                    type="button"
                                    className="btn-close"
                                    onClick={() => !savingLifecycle && setLifecycleModalOpen(false)}
                                    aria-label={translations.Close}
                                />
                            </div>
                            <div className="modal-body">
                                <p className="modal-instructions">
                                    {translations.selecttargetlifecycle} <strong>{business.businessname}</strong>.
                                    {translations.transitionstracked}
                                </p>
                                <div className="stages-options-list">
                                    {lifecycleStages.map((stage) => (
                                        <label
                                            key={stage.value}
                                            className={`stage-option-card ${selectedStage === stage.value ? 'selected' : ''}`}
                                        >
                                            <input
                                                type="radio"
                                                name="lifecycleStage"
                                                value={stage.value}
                                                checked={selectedStage === stage.value}
                                                onChange={(e) => setSelectedStage(e.target.value)}
                                            />
                                            <div className="stage-option-body">
                                                <div className="stage-top">
                                                    <span className={`lifecycle-stage-pill ${getStageBadgeClass(stage.value)}`}>
                                                        {stage.label}
                                                    </span>
                                                </div>
                                                <span className="stage-desc-text">{stage.desc}</span>
                                            </div>
                                        </label>
                                    ))}
                                </div>
                            </div>
                            <div className="modal-footer">
                                <button
                                    type="button"
                                    className="btn btn-secondary"
                                    onClick={() => setLifecycleModalOpen(false)}
                                    disabled={savingLifecycle}
                                >
                                    {translations.cancel}
                                </button>
                                <button
                                    type="button"
                                    className="btn btn-primary"
                                    onClick={handleSaveLifecycle}
                                    disabled={savingLifecycle}
                                >
                                    {savingLifecycle ? translations.updating : translations.updatelifecyclestage}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {confirmImpersonateOpen && (
                <>
                    <div className="modal fade show" style={{ display: 'block', zIndex: 99999 }} tabIndex="-1">
                        <div className="modal-dialog modal-dialog-centered">
                            <div className="modal-content">
                                <div className="modal-header">
                                    <h5 className="modal-title">{translations.confirmtenantimpersonation}</h5>
                                    <button
                                        type="button"
                                        className="btn-close"
                                        onClick={() => setConfirmImpersonateOpen(false)}
                                        disabled={impersonating}
                                    />
                                </div>
                                <div className="modal-body">
                                    <p>
                                        {translations.confirmtenantimpersonationdesc.replace('{name}', data?.business?.businessname || data?.owner?.email || '')}
                                    </p>
                                    <p className="text-muted mb-0" style={{ fontSize: '0.875rem' }}>
                                        {translations.impersonationauditnotice}
                                    </p>
                                </div>
                                <div className="modal-footer">
                                    <button
                                        type="button"
                                        className="btn btn-secondary"
                                        onClick={() => setConfirmImpersonateOpen(false)}
                                        disabled={impersonating}
                                    >
                                        {translations.cancel}
                                    </button>
                                    <button
                                        type="button"
                                        className="btn btn-primary"
                                        onClick={handleConfirmImpersonate}
                                        disabled={impersonating}
                                    >
                                        {impersonating ? <CircularProgress size={16} color="inherit" /> : translations.continue}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div className="modal-backdrop fade show" style={{ zIndex: 99998 }}></div>
                </>
            )}
        </div>
    );
};

export default GetBusinessDetail;
