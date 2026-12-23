import Groups from '@mui/icons-material/Groups';
import Paid from '@mui/icons-material/Paid';
import Payments from '@mui/icons-material/Payments';
import Savings from '@mui/icons-material/Savings';
import Subscriptions from '@mui/icons-material/Subscriptions';
import TrendingDown from '@mui/icons-material/TrendingDown';
import TrendingUp from '@mui/icons-material/TrendingUp';
import AccountCircle from '@mui/icons-material/AccountCircle';
import Autorenew from '@mui/icons-material/Autorenew';
import CancelOutlined from '@mui/icons-material/CancelOutlined';
import PriceCheck from '@mui/icons-material/PriceCheck';
import RocketLaunch from '@mui/icons-material/RocketLaunch';
import ShowChart from '@mui/icons-material/ShowChart';
import PictureAsPdf from '@mui/icons-material/PictureAsPdf';
import WorkspacePremium from '@mui/icons-material/WorkspacePremium';
import Storefront from '@mui/icons-material/Storefront';
import AddBusiness from '@mui/icons-material/AddBusiness';
import ArrowForward from '@mui/icons-material/ArrowForward';
import FileDownloadOutlined from '@mui/icons-material/FileDownloadOutlined';
import LocalOfferOutlined from '@mui/icons-material/LocalOfferOutlined';
import ShieldOutlined from '@mui/icons-material/ShieldOutlined';
import Tune from '@mui/icons-material/Tune';
import HistoryOutlined from '@mui/icons-material/HistoryOutlined';
import AccessTime from '@mui/icons-material/AccessTime';
import ChevronRight from '@mui/icons-material/ChevronRight';
import { Tooltip as MuiTooltip, Typography } from "@mui/material";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Area, AreaChart, Bar, BarChart, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useLanguage } from '../../Context/LanguageContext';
import "../../Scss/Home/Dashboard/dashboard.scss";
import AlertMessage from "../Custom/AlertMessage";
import WarningModal from "../Custom/WarningModal";
import DashboardSkeleton from "../Custom/DashboardSkeleton";
import profilePlaceholder from '../../assets/profile-placeholder.png';
import { useFiscalYear } from "../../Context/FiscalYearContext";
import { exportExecutiveDashboardPdf } from "../../utils/exportExecutiveDashboardPdf";
import { getAuditCategoryLabel } from "../../utils/auditCategoryHelpers";

const getActivityIconConfig = (activity) => {
    const cat = String(activity?.category || '').toLowerCase();
    const action = String(activity?.action || '').toLowerCase();

    if (cat === 'exports' || action.includes('export')) {
        return {
            icon: <FileDownloadOutlined className="activity-avatar-icon" />,
            catClass: 'audit-cat-pill--exports',
            wrapClass: 'icon-wrap--exports'
        };
    }
    if (action.includes('coupon') || action.includes('discount')) {
        return {
            icon: <LocalOfferOutlined className="activity-avatar-icon" />,
            catClass: 'audit-cat-pill--coupons',
            wrapClass: 'icon-wrap--coupons'
        };
    }
    if (cat === 'subscriptions' || action.includes('plan') || action.includes('subscri')) {
        return {
            icon: <WorkspacePremium className="activity-avatar-icon" />,
            catClass: 'audit-cat-pill--subscriptions',
            wrapClass: 'icon-wrap--subscriptions'
        };
    }
    if (cat === 'users' || action.includes('user') || action.includes('owner') || action.includes('tenant') || action.includes('employee') || action.includes('customer')) {
        return {
            icon: <AccountCircle className="activity-avatar-icon" />,
            catClass: 'audit-cat-pill--users',
            wrapClass: 'icon-wrap--users'
        };
    }
    if (cat === 'security' || action.includes('login') || action.includes('password') || action.includes('auth')) {
        return {
            icon: <ShieldOutlined className="activity-avatar-icon" />,
            catClass: 'audit-cat-pill--security',
            wrapClass: 'icon-wrap--security'
        };
    }
    if (cat === 'settings' || action.includes('setting') || action.includes('config')) {
        return {
            icon: <Tune className="activity-avatar-icon" />,
            catClass: 'audit-cat-pill--settings',
            wrapClass: 'icon-wrap--settings'
        };
    }
    return {
        icon: <HistoryOutlined className="activity-avatar-icon" />,
        catClass: 'audit-cat-pill--system',
        wrapClass: 'icon-wrap--system'
    };
};

const Dashboard = () => {
    const navigate = useNavigate();
    const { translations, isRtl } = useLanguage();
    const { selectedFiscalYear } = useFiscalYear();
    const [warningMessage, setWarningMessage] = useState("");
    const [showWarning, setShowWarning] = useState(false);
    const [alertMessage, setAlertMessage] = useState("");
    const [pdfLoading, setPdfLoading] = useState(false);

    const adminPanelBackendPath = import.meta.env.VITE_BACKEND_URL;
    const tokenname = import.meta.env.VITE_AdminTOKEN_NAME;
    const token = localStorage.getItem(tokenname);
    const [rawData, setRawData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchDashboardData = async () => {
            if (!token || !selectedFiscalYear) {
                setLoading(false);
                return;
            }
            try {
                setLoading(true);
                const response = await fetch(`${adminPanelBackendPath}/Main/GetDashboard/${selectedFiscalYear}`, {
                    method: "GET",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json",
                        "x-user": "admin"
                    },
                });
                const data = await response.json();
                if (response.ok) {
                    setRawData(data);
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

        fetchDashboardData();
    }, [selectedFiscalYear, token, adminPanelBackendPath, translations]);

    const dashboardData = useMemo(() => ({
        activeSubscriptionCount: rawData?.activeSubscriptionCount || 0,
        totalOwnerCount: rawData?.totalOwnerCount || 0,
        totalTaxSum: rawData?.totalTaxSum || 0,
        totalSubtotalSum: rawData?.totalSubtotalSum || 0,
        totalPriceSum: rawData?.totalPriceSum || 0,
        monthlySummary: rawData?.monthlySummary || [],
        monthWiseAmounts: rawData?.monthWiseAmounts || [],
        kpiDifferences: rawData?.kpiDifferences || {},
        recentlyAddedOwners: rawData?.recentlyAddedOwners || [],
        recentlyAddedBusinesses: rawData?.recentlyAddedBusinesses || [],
        topOwners: rawData?.topOwners || [],
        liveActivityFeed: rawData?.liveActivityFeed || [],
        cohortRetention: rawData?.cohortRetention || [],
    }), [rawData]);

    const saasMetrics = useMemo(() => ({
        mrr: rawData?.saasMetrics?.mrr ?? 0,
        arr: rawData?.saasMetrics?.arr ?? 0,
        arpu: rawData?.saasMetrics?.arpu ?? 0,
        churnRate: rawData?.saasMetrics?.churnRate ?? 0,
        nrr: rawData?.saasMetrics?.nrr ?? 100,
        conversionRate: rawData?.saasMetrics?.conversionRate ?? 0,
        activePayingOwnerCount: rawData?.saasMetrics?.activePayingOwnerCount ?? 0,
        cancelledSubscriptionCount: rawData?.saasMetrics?.cancelledSubscriptionCount ?? 0,
        convertedOwnersCount: rawData?.saasMetrics?.convertedOwnersCount ?? 0,
        totalOwnersCount: rawData?.saasMetrics?.totalOwnersCount ?? 0,
    }), [rawData]);

    const currencyDetails = useMemo(() => {
        return rawData?.currencyDetails || rawData?.currency || {};
    }, [rawData]);

    useEffect(() => {
        if (translations.Dashboard) document.title = translations.Dashboard;

        const successMessage = localStorage.getItem('loginSuccessMessage');
        if (successMessage) {
            setAlertMessage(successMessage);
            localStorage.removeItem('loginSuccessMessage');
        }
    }, [translations]);

    const formatCurrency = (amount, details) => {
        if (!details || Object.keys(details).length === 0) return amount;

        const { decimal, thousandseparator, decimalseparator, currencysymbol, currencyposition } = details;
        const decimalPlaces = (decimal !== undefined && decimal !== null && decimal !== "") ? Number(decimal) : 2;
        let formattedAmount = parseFloat(amount || 0).toFixed(decimalPlaces);
        formattedAmount = formattedAmount.replace(/\B(?=(\d{3})+(?!\d))/g, thousandseparator !== undefined && thousandseparator !== null ? thousandseparator : ',');
        if (decimalseparator && decimalseparator !== '.') formattedAmount = formattedAmount.replace('.', decimalseparator);

        switch (currencyposition) {
            case "left": return `${currencysymbol || ''}${formattedAmount}`;
            case "left-space": return `${currencysymbol || ''} ${formattedAmount}`;
            case "right": return `${formattedAmount}${currencysymbol || ''}`;
            case "right-space": return `${formattedAmount} ${currencysymbol || ''}`;
            default: return `${formattedAmount}${currencysymbol || ''}`;
        }
    };

    const parseKpiNumber = (value) => {
        if (value === null || value === undefined || value === "") return null;
        const num = parseFloat(String(value).replace("+", "").replace("%", "").trim());
        return Number.isNaN(num) ? null : num;
    };

    const formatKpiDifference = (value) => {
        const num = parseKpiNumber(value);
        if (num === null) return null;
        const prefix = num > 0 ? "+" : "";
        return `${prefix}${num}%`;
    };

    const getKpiDifferenceClassName = (value) => {
        const num = parseKpiNumber(value);
        if (num === null || num === 0) return "neutral";
        return num > 0 ? "positive" : "negative";
    };

    const renderKpiDifferenceIcon = (value) => {
        const num = parseKpiNumber(value);
        if (num === null || num === 0) return null;
        if (num < 0) return <TrendingDown className="card-difference-icon" />;
        return <TrendingUp className="card-difference-icon" />;
    };

    const kpiDifferences = dashboardData.kpiDifferences || {};

    const handleExportPdf = async () => {
        try {
            setPdfLoading(true);
            await exportExecutiveDashboardPdf({
                dashboardData,
                saasMetrics,
                currencyDetails,
                formatCurrency,
                fiscalYearLabel: selectedFiscalYear,
                translations
            });
        } catch (err) {
            console.error("Failed to generate executive PDF report:", err);
            setWarningMessage(translations.servererror);
            setShowWarning(true);
        } finally {
            setPdfLoading(false);
        }
    };

    const handleOwnersCardClick = () => navigate('/Users/Owner');
    const handleSubscriptionCardClick = () => navigate('/Reports/SubscriptionHistory');
    const handleTaxCardClick = () => navigate('/Reports/TaxReport');

    const cardData = [
        {
            name: translations.owners,
            count: dashboardData.totalOwnerCount || 0,
            difference: kpiDifferences.ownerCountDifference,
            icon: <Groups className="card-icon" />,
            onClick: handleOwnersCardClick,
            isClickable: true,
            variant: "highlight",
        },
        {
            name: translations.activesubscriptions,
            count: dashboardData.activeSubscriptionCount || 0,
            icon: <Subscriptions className="card-icon" />,
            onClick: handleSubscriptionCardClick,
            isClickable: true,
            variant: "positive",
        },
        {
            name: translations.totaltax,
            count: formatCurrency(dashboardData.totalTaxSum || 0, currencyDetails),
            difference: kpiDifferences.taxDifference,
            icon: <Payments className="card-icon" />,
            onClick: handleTaxCardClick,
            isClickable: true,
            variant: "warning",
        },
        {
            name: translations.totalearning,
            count: formatCurrency(dashboardData.totalSubtotalSum || 0, currencyDetails),
            difference: kpiDifferences.subtotalDifference,
            icon: <Paid className="card-icon" />,
            onClick: handleSubscriptionCardClick,
            isClickable: true,
            variant: "income",
        },
        {
            name: translations.totalrevenue,
            count: formatCurrency(dashboardData.totalPriceSum || 0, currencyDetails),
            difference: kpiDifferences.revenueDifference,
            icon: <Savings className="card-icon" />,
            onClick: handleSubscriptionCardClick,
            isClickable: true,
            variant: "revenue",
        },
    ];

    const saasCardList = [
        {
            label: translations.mrrlabel,
            title: translations.mrr,
            value: formatCurrency(saasMetrics.mrr, currencyDetails),
            subLabel: `${translations.arrlabel}: ${formatCurrency(saasMetrics.arr, currencyDetails)}`,
            chip: translations.runrate,
            chipType: "positive",
            icon: <ShowChart className="saas-card-icon" style={{ color: "#10b981" }} />,
        },
        {
            label: translations.arrlabel,
            title: translations.arr,
            value: formatCurrency(saasMetrics.arr, currencyDetails),
            subLabel: translations.arrformula,
            chip: translations.annualized,
            chipType: "neutral",
            icon: <PriceCheck className="saas-card-icon" style={{ color: "#3b82f6" }} />,
        },
        {
            label: translations.arpulabel,
            title: translations.arpu,
            value: `${formatCurrency(saasMetrics.arpu, currencyDetails)}${translations.permonthshort}`,
            subLabel: `${saasMetrics.activePayingOwnerCount} ${translations.payingaccounts}`,
            chip: translations.peraccount,
            chipType: "neutral",
            icon: <AccountCircle className="saas-card-icon" style={{ color: "#8b5cf6" }} />,
        },
        {
            label: translations.nrrlabel,
            title: translations.nrr,
            value: `${saasMetrics.nrr}%`,
            subLabel: translations.retentionrate,
            chip: saasMetrics.nrr >= 100 ? translations.expansion : translations.contraction,
            chipType: saasMetrics.nrr >= 100 ? "positive" : "warning",
            icon: <Autorenew className="saas-card-icon" style={{ color: saasMetrics.nrr >= 100 ? "#10b981" : "#f59e0b" }} />,
        },
        {
            label: translations.churnratelabel,
            title: translations.churnrate,
            value: `${saasMetrics.churnRate}%`,
            subLabel: `${saasMetrics.cancelledSubscriptionCount} ${translations.cancellations}`,
            chip: saasMetrics.churnRate <= 5 ? translations.lowchurn : translations.highchurn,
            chipType: saasMetrics.churnRate <= 5 ? "positive" : "negative",
            icon: <CancelOutlined className="saas-card-icon" style={{ color: saasMetrics.churnRate <= 5 ? "#10b981" : "#ef4444" }} />,
        },
        {
            label: translations.conversionlabel,
            title: translations.conversionrate,
            value: `${saasMetrics.conversionRate}%`,
            subLabel: `${saasMetrics.convertedOwnersCount}/${saasMetrics.totalOwnersCount} ${translations.converted}`,
            chip: translations.funnel,
            chipType: "positive",
            icon: <RocketLaunch className="saas-card-icon" style={{ color: "#ec4899" }} />,
        },
    ];

    const monthNames = [
        translations.Jan,
        translations.Feb,
        translations.Mar,
        translations.Apr,
        translations.May,
        translations.Jun,
        translations.Jul,
        translations.Aug,
        translations.Sep,
        translations.Oct,
        translations.Nov,
        translations.Dec
    ];

    const initialChartData = monthNames.map((month) => ({ month, Revenue: 0, Orders: 0 }));

    (dashboardData.monthlySummary || []).forEach((item) => {
        const monthIndex = (item._id ?? 0) - 1;
        if (monthIndex >= 0 && monthIndex < 12) {
            initialChartData[monthIndex].Revenue = item.monthlyRevenue ?? 0;
            initialChartData[monthIndex].Orders = item.subscriptionCount ?? 0;
        }
    });

    const englishShortMonths = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const englishFullMonths = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

    (dashboardData.monthWiseAmounts || []).forEach((item) => {
        let monthIndex = englishShortMonths.indexOf(item.month);
        if (monthIndex === -1) {
            monthIndex = englishFullMonths.indexOf(item.month);
        }
        if (monthIndex >= 0 && !dashboardData.monthlySummary?.length) {
            initialChartData[monthIndex].Revenue = item.totalAmount ?? 0;
            initialChartData[monthIndex].Orders = item.subscriptionCount ?? 0;
        }
    });

    const chartData = [...initialChartData];

    const yAxisWidth = useMemo(() => {
        const maxVal = Math.max(...chartData.map((item) => Number(item.Revenue) || 0), 0);
        // Estimate the upper tick value that Recharts may render (~20-30% higher than maxVal)
        const estimatedMaxTick = maxVal > 0 ? maxVal * 1.3 : 0;
        const sampleFormatted = formatCurrency(estimatedMaxTick, currencyDetails);
        const charLength = String(sampleFormatted || "").length;
        // Allocate space per character with safety buffer so currency symbol and full digits are never clipped
        return Math.max(90, Math.ceil(charLength * 10) + 15);
    }, [chartData, currencyDetails]);

    const CustomTooltip = ({ active, payload, label, translations, currencyDetails, formatCurrency }) => {
        if (active && payload && payload.length) {
            return (
                <div className="custom-tooltip">
                    <p className="label">{`${label}`}</p>
                    {payload.map((entry, index) => (
                        <p key={index} className="tooltip-data">
                            {`${entry.dataKey === "Revenue" ? translations.revenue : translations.subscriptions}: ${entry.dataKey === "Revenue" ? formatCurrency(entry.value, currencyDetails) : entry.value}`}
                        </p>
                    ))}
                </div>
            );
        }
        return null;
    };

    if (loading) {
        return (
            <>
                {alertMessage && <AlertMessage message={alertMessage} onClose={() => setAlertMessage("")} />}
                {showWarning && <WarningModal message={warningMessage} onClose={() => setShowWarning(false)} />}
                <DashboardSkeleton />
            </>
        );
    }

    return (<>
        {alertMessage && <AlertMessage message={alertMessage} onClose={() => setAlertMessage("")} />}
        {showWarning && <WarningModal message={warningMessage} onClose={() => setShowWarning(false)} />}
        <div className={`dashboard-container ${isRtl ? 'rtl-dashboard' : ''}`} dir={isRtl ? 'rtl' : 'ltr'}>
            {/* Top Header Quick Actions Toolbar (Matches Owner Panel design) */}
            <div className="dashboard-action-toolbar">
                <div className="toolbar-info">
                    <Typography variant="h5" className="toolbar-title">
                        {translations.Dashboard}
                    </Typography>
                </div>

                <div className="toolbar-actions-group">
                    <div className="toolbar-buttons">
                        <MuiTooltip title={pdfLoading ? translations.generatingpdf : translations.downloadexecutivereport} arrow placement="bottom">
                            <button
                                type="button"
                                className="dashboard-action-btn primary-action"
                                onClick={handleExportPdf}
                                disabled={pdfLoading}
                                aria-label={translations.downloadexecutivereport}
                            >
                                <PictureAsPdf className="action-btn-icon" />
                            </button>
                        </MuiTooltip>

                        <MuiTooltip title={translations.owners} arrow placement="bottom">
                            <button
                                type="button"
                                className="dashboard-action-btn secondary-action"
                                onClick={() => navigate('/Users/Owner')}
                                aria-label={translations.owners}
                            >
                                <AccountCircle className="action-btn-icon" />
                            </button>
                        </MuiTooltip>

                        <MuiTooltip title={translations.Business} arrow placement="bottom">
                            <button
                                type="button"
                                className="dashboard-action-btn outline-action"
                                onClick={() => navigate('/Home/Business')}
                                aria-label={translations.Business}
                            >
                                <Storefront className="action-btn-icon" />
                            </button>
                        </MuiTooltip>

                        <MuiTooltip title={translations.Branches} arrow placement="bottom">
                            <button
                                type="button"
                                className="dashboard-action-btn outline-action"
                                onClick={() => navigate('/Home/Branches')}
                                aria-label={translations.Branches}
                            >
                                <AddBusiness className="action-btn-icon" />
                            </button>
                        </MuiTooltip>

                        <MuiTooltip title={translations.plans} arrow placement="bottom">
                            <button
                                type="button"
                                className="dashboard-action-btn outline-action"
                                onClick={() => navigate('/Subscription/Plan')}
                                aria-label={translations.plans}
                            >
                                <WorkspacePremium className="action-btn-icon" />
                            </button>
                        </MuiTooltip>
                    </div>
                </div>
            </div>

            <div className="kpi-summary-cards">
                {cardData.map((card, index) => (
                    <div
                        key={index}
                        className={`kpi-card ${card.variant || ''}`}
                        onClick={card.isClickable ? card.onClick : undefined}
                        style={{ cursor: card.isClickable ? 'pointer' : 'default' }}
                    >
                        <div className="kpi-info">
                            <span className="kpi-title">{card.name}</span>
                            <span className="kpi-value">{card.count}</span>
                            {card.difference !== undefined && card.difference !== null && formatKpiDifference(card.difference) && (
                                <div className={`card-difference-wrap ${getKpiDifferenceClassName(card.difference)}`}>
                                    {renderKpiDifferenceIcon(card.difference)}
                                    <span className="card-difference">
                                        {formatKpiDifference(card.difference)}
                                    </span>
                                </div>
                            )}
                        </div>
                        <div className="kpi-icon-box">{card.icon}</div>
                    </div>
                ))}
            </div>

            <div className="saas-metrics-section">
                <Typography variant="h6" className="section-title">
                    {translations.saasfinancialperformance}
                </Typography>

                <div className="saas-metrics-grid">
                    {saasCardList.map((item, idx) => (
                        <div
                            key={idx}
                            className="saas-metric-card"
                            title={item.title}
                        >
                            <div className="saas-card-top">
                                <span className="saas-card-label">{item.label}</span>
                                {item.icon}
                            </div>
                            <div className="saas-card-value">{item.value}</div>
                            <div className="saas-card-sub">
                                <span className={`saas-chip ${item.chipType}`}>{item.chip}</span>
                                <span className="saas-sub-text">{item.subLabel}</span>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            <div className="dashboard-row row-1">
                <div className="chart-container monthly-revenue-chart">
                    <Typography variant="h6" className="chart-title">{translations.monthlyrevenue}</Typography>
                    <ResponsiveContainer width="100%" height={350}>
                        <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 15, bottom: 0 }}>
                            <XAxis dataKey="month" className="chart-axis" interval={0} axisLine={false} tickLine={false} />
                            <YAxis className="chart-axis" axisLine={false} tickLine={false} width={yAxisWidth} tickFormatter={(value) => formatCurrency(value, currencyDetails)} />
                            <Tooltip content={(props) => <CustomTooltip {...props} translations={translations} currencyDetails={currencyDetails} formatCurrency={formatCurrency} />} />
                            <Legend className="chart-legend" />
                            <Area type="monotone" dataKey="Revenue" stroke="var(--primary-color)" fill="var(--primary-color)" fillOpacity={0.3} strokeWidth={4} name={translations.revenue} />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>

                <div className="recently-added-container">
                    <Typography variant="h6" className="section-title">
                        {translations.recentowners}
                    </Typography>
                    {dashboardData.recentlyAddedOwners && dashboardData.recentlyAddedOwners.length > 0 ? (
                        <div className="owners-list">
                            {dashboardData.recentlyAddedOwners.map((owner, index) => (
                                <div key={index} className="owner-item-card" onClick={() => navigate('/Users/Owner')}>
                                    <div className="owner-content">
                                        <div className="owner-image">
                                            <img
                                                src={owner.imageUrl || profilePlaceholder}
                                                alt={`${owner.ownerfirstname} ${owner.ownerlastname}`}
                                                className="owner-avatar"
                                            />
                                        </div>
                                        <div className="owner-details">
                                            <Typography variant="body1" className="owner-name">
                                                {owner.ownerfirstname} {owner.ownerlastname}
                                            </Typography>
                                            <Typography variant="body2" className="owner-email">
                                                {owner.email}
                                            </Typography>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="no-data-message">
                            <Typography variant="body2">
                                {translations.notfoundrecentowners}
                            </Typography>
                        </div>
                    )}
                </div>
            </div>

            <div className="dashboard-row row-2">
                <div className="recently-added-container">
                    <Typography variant="h6" className="section-title">
                        {translations.recentbusinesses}
                    </Typography>
                    {dashboardData.recentlyAddedBusinesses && dashboardData.recentlyAddedBusinesses.length > 0 ? (
                        <div className="businesses-list">
                            {dashboardData.recentlyAddedBusinesses.map((business, index) => (
                                <div key={index} className="business-item-card" onClick={() => navigate('/Users/Owner')}>
                                    <div className="business-content">
                                        <div className="business-image">
                                            <img
                                                src={business.imageUrl}
                                                alt={business.businessname}
                                                className="business-avatar"
                                            />
                                        </div>
                                        <div className="business-details">
                                            <Typography variant="body1" className="business-name">
                                                {business.businessname}
                                            </Typography>
                                            <Typography variant="body2" className="business-email">
                                                {business.email}
                                            </Typography>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="no-data-message">
                            <Typography variant="body2">
                                {translations.notfoundrecentbusinesses}
                            </Typography>
                        </div>
                    )}
                </div>

                <div className="chart-container monthly-order-chart">
                    <Typography variant="h6" className="chart-title">{translations.monthlysubscriptions}</Typography>
                    <ResponsiveContainer width="100%" height={350}>
                        <BarChart data={chartData} barSize={22} margin={{ top: 10, right: 30, left: 10, bottom: 0 }}>
                            <XAxis dataKey="month" className="chart-axis" axisLine={false} tickLine={false} />
                            <YAxis className="chart-axis" axisLine={false} tickLine={false} width={65} allowDecimals={false} tickFormatter={(value) => Math.round(value)} />
                            <Tooltip content={(props) => <CustomTooltip {...props} translations={translations} currencyDetails={currencyDetails} formatCurrency={formatCurrency} />} />
                            <Legend className="chart-legend" />
                            <Bar dataKey="Orders" fill="var(--primary-color)" name={translations.subscriptions} radius={[10, 10, 10, 10]} isAnimationActive={false} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            <div className="dashboard-row row-3">
                <div className="leaderboard-container">
                    <div className="section-header-wrap">
                        <div className="header-left">
                            <WorkspacePremium className="section-header-icon gold" />
                            <div>
                                <Typography variant="h6" className="section-title">
                                    {translations.topowners}
                                </Typography>
                                <span className="section-subtitle">
                                    {translations.topownerssubtitle}
                                </span>
                            </div>
                        </div>
                    </div>

                    {dashboardData.topOwners && dashboardData.topOwners.length > 0 ? (
                        <div className="tablediv leaderboard-tablediv">
                            <table className="leaderboardtable">
                                <thead>
                                    <tr>
                                        <th>{translations.Owner}</th>
                                        <th>{translations.Plan}</th>
                                        <th>{translations.Branches}</th>
                                        <th>{translations.totalspent}</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {dashboardData.topOwners.map((owner, idx) => (
                                        <tr
                                            key={owner.ownerId || idx}
                                            onClick={() => navigate('/Users/Owner')}
                                        >
                                            <td className="owner-cell">
                                                <div className="container owner-container">
                                                    <img
                                                        src={owner.imageUrl || profilePlaceholder}
                                                        alt={owner.ownerName}
                                                        className="owner-image"
                                                    />
                                                    <div className="owner-details">
                                                        <span className="owner-name">{owner.ownerName}</span>
                                                        {owner.email && (
                                                             <span className="owner-email">{owner.email}</span>
                                                        )}
                                                    </div>
                                                </div>
                                            </td>
                                            <td>
                                                <span className="plan-badge">
                                                    {owner.planName}
                                                </span>
                                            </td>
                                            <td>
                                                <span className="branch-count-chip">
                                                    <Storefront className="chip-icon" />
                                                    {owner.branchCount || 0}
                                                </span>
                                            </td>
                                            <td className="spent-cell">
                                                <span className="spent-amount">
                                                    {formatCurrency(owner.totalSpent || 0, currencyDetails)}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <div className="no-data-message">
                            <Typography variant="body2">{translations.nodatafound}</Typography>
                        </div>
                    )}
                </div>

                <div className="cohort-matrix-container">
                    <div className="section-header-wrap">
                        <div className="header-left">
                            <Autorenew className="section-header-icon green" />
                            <div>
                                <Typography variant="h6" className="section-title">
                                    {translations.cohortretention}
                                </Typography>
                                <span className="section-subtitle">
                                    {translations.cohortretentionsubtitle}
                                </span>
                            </div>
                        </div>
                    </div>

                    {dashboardData.cohortRetention && dashboardData.cohortRetention.length > 0 ? (
                        <div className="cohort-cards-list">
                            {dashboardData.cohortRetention.map((cohort, idx) => (
                                <div key={idx} className="cohort-item-card">
                                    <div className="cohort-card-top">
                                        <span className="cohort-quarter-name">{cohort.quarter}</span>
                                        <span className={`cohort-health-badge ${cohort.health}`}>
                                            {cohort.health === 'healthy' ? translations.healthy : cohort.health === 'warning' ? translations.warning : translations.atrisk}
                                        </span>
                                    </div>
                                    <div className="cohort-progress-wrap">
                                        <div className="progress-bar-bg">
                                            <div
                                                className={`progress-bar-fill ${cohort.health}`}
                                                style={{ width: `${Math.min(cohort.retentionRate || 0, 100)}%` }}
                                            />
                                        </div>
                                        <span className="cohort-rate-val">{cohort.retentionRate}%</span>
                                    </div>
                                    <div className="cohort-meta-row">
                                        <span className="cohort-count-text">
                                            {cohort.activeTenants} / {cohort.newTenants} {translations.activecohort}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="no-data-message">
                            <Typography variant="body2">{translations.nodatafound}</Typography>
                        </div>
                    )}
                </div>
            </div>

            <div className="dashboard-row row-4">
                <div className="live-activity-container">
                    <div className="section-header-wrap">
                        <div className="header-left">
                            <span className="live-pulse-dot" />
                            <div>
                                <Typography variant="h6" className="section-title">
                                    {translations.liveactivity}
                                </Typography>
                                <span className="section-subtitle">
                                    {translations.liveactivitysubtitle}
                                </span>
                            </div>
                        </div>
                        <div className="header-right">
                            <button
                                type="button"
                                className="view-all-logs-btn"
                                onClick={() => navigate('/System/AuditLogs')}
                            >
                                <span>{translations.viewalllogs}</span>
                                <ArrowForward className="btn-icon" />
                            </button>
                        </div>
                    </div>

                    {dashboardData.liveActivityFeed && dashboardData.liveActivityFeed.length > 0 ? (
                        <div className="activity-stream-list">
                            {dashboardData.liveActivityFeed.map((activity, idx) => {
                                const { icon, catClass, wrapClass } = getActivityIconConfig(activity);
                                return (
                                    <div
                                        key={activity.id || idx}
                                        className="activity-stream-item"
                                        onClick={() => navigate('/System/AuditLogs')}
                                        role="button"
                                        tabIndex={0}
                                    >
                                        <div className={`activity-icon-avatar ${wrapClass}`}>
                                            {icon}
                                        </div>
                                        <div className="activity-main-info">
                                            <div className="activity-title-row">
                                                <span className="activity-action-name">{activity.action}</span>
                                                <span className={`activity-category-pill ${catClass}`}>{getAuditCategoryLabel(activity.category, translations)}</span>
                                            </div>
                                            {activity.description && (
                                                <p className="activity-desc">{activity.description}</p>
                                            )}
                                            <div className="activity-meta-row">
                                                <span className="meta-badge">
                                                    <span className="meta-label">{translations.PerformedBy}:</span>
                                                    <strong className="meta-val">{activity.performedBy}</strong>
                                                </span>
                                                <span className="meta-badge">
                                                    <span className="meta-label">{translations.TargetResource}:</span>
                                                    <strong className="meta-val">{activity.targetResource}</strong>
                                                </span>
                                            </div>
                                        </div>
                                        <div className="activity-item-right">
                                            <div className="activity-time-wrap">
                                                <AccessTime className="time-icon" />
                                                <span>{activity.createdAtFormatted || '-'}</span>
                                            </div>
                                            <div className="activity-arrow-wrap">
                                                <ChevronRight className="item-arrow" />
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="no-data-message">
                            <Typography variant="body2">{translations.nodatafound}</Typography>
                        </div>
                    )}
                </div>
            </div>
        </div>
    </>);
};

export default Dashboard;
