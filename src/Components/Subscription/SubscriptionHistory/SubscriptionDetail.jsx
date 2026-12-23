import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import PaymentsOutlinedIcon from "@mui/icons-material/PaymentsOutlined";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import ScheduleOutlinedIcon from "@mui/icons-material/ScheduleOutlined";
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from "react-router-dom";
import { useLanguage } from '../../../Context/LanguageContext';
import { useAuth } from '../../../Middleware/Auth';
import WarningModal from '../../../Pages/Custom/WarningModal';
import DetailSkeleton from '../../../Pages/Custom/DetailSkeleton';
import '../../../Scss/Subscription/SubscriptionHistory/subscriptiondetail.scss';
import CheckToken from '../../../utils/CheckToken';
import HandleUnauthorized from '../../../utils/HandleUnauthorized';
import { formatDuration } from '../../../utils/DurationFormatter';
import { formatPlanPrice, formatTaxPrice } from '../../../utils/CurrencyFormatter';
import { getModuleDefs, getModuleList } from '../../../utils/PlanUtils';
import profilePlaceholder from '../../../assets/profile-placeholder.png';

const SubscriptionDetail = () => {
    const { translations } = useLanguage();
    const navigate = useNavigate();
    const { id } = useParams();
    const { logoutUser } = useAuth();
    const [warningMessage, setWarningMessage] = useState("");
    const [showWarning, setShowWarning] = useState(false);
    const [loading, setLoading] = useState(true);
    const [subscription, setSubscription] = useState(null);
    const [currency, setCurrency] = useState(null);
    const tokenname = import.meta.env.VITE_AdminTOKEN_NAME;
    const token = localStorage.getItem(tokenname);
    const adminPanelBackendPath = import.meta.env.VITE_BACKEND_URL;

    useEffect(() => {
        if (translations.subscriptiondetails) document.title = translations.subscriptiondetails;
    }, [translations]);

    useEffect(() => {
        if (!CheckToken(token, logoutUser, navigate)) return;

        const fetchSubscriptionDetail = async () => {
            try {
                setLoading(true);
                const response = await fetch(`${adminPanelBackendPath}/Subscription/GetSubscriptionHistoryDetails/${id}`, {
                    method: 'GET',
                    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "x-user": "admin" },
                });
                const result = await response.json();
                if (HandleUnauthorized(result, logoutUser, navigate)) return;

                if (response.ok) {
                    const subscriptionData = result.subscriptionHistoryDetails || null;
                    setSubscription(subscriptionData);
                    setCurrency(result.currency || null);
                    if (subscriptionData?.planname) {
                        document.title = `${subscriptionData.planname} - ${translations.subscriptiondetails}`;
                    }
                } else {
                    const errorMessages = {
                        "Owner not found": translations.ownernotfound,
                        "Subscription not found": translations.subscriptionnotfound,
                        "Server error": translations.servererror
                    };
                    setWarningMessage(errorMessages[result.message] || translations.servererror);
                    setShowWarning(true);
                }
            } catch {
                setWarningMessage(translations.servererror);
                setShowWarning(true);
            } finally {
                setLoading(false);
            }
        };

        fetchSubscriptionDetail();
    }, [navigate, id, logoutUser, adminPanelBackendPath, translations, token]);

    const getStatusTranslation = (status) => {
        const statusLower = (status || '').toLowerCase();
        const statusTranslations = {
            'active': translations.active,
            'expired': translations.expired,
            'cancelled': translations.cancelled
        };
        return statusTranslations[statusLower] || status;
    };

    const statusClass =
        subscription?.status?.toLowerCase() === 'active'
            ? 'is-active'
            : subscription?.status?.toLowerCase() === 'expired'
                ? 'is-expired'
                : subscription?.status?.toLowerCase() === 'cancelled'
                    ? 'is-cancelled'
                    : 'is-default';

    const durationText =
        subscription?.duration && subscription?.durationvalue
            ? formatDuration(subscription.durationvalue, subscription.duration, translations)
            : subscription?.duration || '—';

    const addonAmount =
        subscription?.addonamount !== undefined && subscription?.addonamount !== null
            ? Number(subscription.addonamount)
            : Array.isArray(subscription?.addons)
                ? subscription.addons.reduce(
                    (sum, a) => sum + (Number(a.price) || 0) * (Number(a.quantity) || 1),
                    0,
                )
                : 0;

    const discountAmount = Number(subscription?.discountamount) || 0;
    const couponDiscountAmount = Number(subscription?.coupondiscountamount) || 0;
    const referralDiscountAmount = Number(subscription?.referraldiscountamount) || 0;
    const totalDiscountAmount =
        discountAmount + couponDiscountAmount + referralDiscountAmount;
    const priceAfterPlanDiscount = (subscription?.price ?? 0) - discountAmount;
    const subtotalWithAddons = priceAfterPlanDiscount + addonAmount;
    const amountAfterDiscount = Math.max(
        subtotalWithAddons - couponDiscountAmount - referralDiscountAmount,
        0,
    );
    const totalTaxAmount = subscription?.taxesamount ?? 0;
    const totalAmount = subscription?.totalamount ?? 0;
    const currencyName = currency?.currency;
    const formatMoney = (value) => formatPlanPrice(value ?? 0, currency);

    const getTaxLineAmount = (tax) => {
        if (tax.taxtype === 'percentage') {
            return (amountAfterDiscount * tax.price) / 100;
        }
        return tax.price || 0;
    };

    const renderLimitValue = (limit) => {
        if (
            subscription?.planaccess === 'unlimited' ||
            subscription?.planaccess === 'Unlimited'
        ) {
            return translations.Unlimited;
        }
        if (limit.limit !== undefined && limit.limit !== null) {
            if (
                limit.limit === -1 ||
                limit.limit === 'unlimited' ||
                limit.limit === '-1'
            ) {
                return translations.Unlimited;
            }
            if (
                limit.usagelimits !== undefined &&
                limit.usagelimits !== null
            ) {
                return `${limit.usagelimits} / ${limit.limit}`;
            }
            return limit.limit;
        }
        return '-';
    };

    const isUnlimitedAccess =
        subscription?.planaccess?.toLowerCase() === 'unlimited' ||
        subscription?.plan?.planaccess?.toLowerCase() === 'unlimited';

    let planLimitsList = [];
    if (subscription?.planlimits && subscription.planlimits.length > 0) {
        planLimitsList = subscription.planlimits.map((limit) => {
            const numericLimit = Number(limit.limit);
            const numericUsage = Number(limit.usagelimits);
            const hasProgress =
                !isUnlimitedAccess &&
                limit.limit !== undefined &&
                limit.limit !== null &&
                limit.limit !== -1 &&
                limit.limit !== '-1' &&
                limit.limit !== 'unlimited' &&
                Number.isFinite(numericLimit) &&
                numericLimit > 0 &&
                limit.usagelimits !== undefined &&
                limit.usagelimits !== null &&
                Number.isFinite(numericUsage);
            const pct = hasProgress
                ? Math.min(100, Math.max(0, Math.round((numericUsage / numericLimit) * 100)))
                : null;
            const isAtLimit = hasProgress && numericUsage >= numericLimit;
            return {
                page: limit.page,
                value: renderLimitValue(limit),
                pct,
                isAtLimit,
            };
        });
    } else if (isUnlimitedAccess) {
        planLimitsList = [
            { page: translations.Business, value: translations.Unlimited, pct: null, isAtLimit: false },
            { page: translations.branch, value: translations.Unlimited, pct: null, isAtLimit: false },
        ];
    }

    const activeModules = getModuleList(subscription, translations);

    return (<>
        {showWarning && <WarningModal message={warningMessage} onClose={() => setShowWarning(false)} />}
        <div className="SubscriptionDetail-container">
            <div className="subscriptiondetail-container">
                <div className="subscriptiondetail-page-head">
                    <h6 className="subscriptiondetail-headingname">{translations.subscriptiondetails}</h6>
                    <button
                        type="button"
                        className="subscriptiondetail-back"
                        onClick={() => navigate("/Reports/SubscriptionHistory")}
                    >
                        <ArrowBackIcon className="subscriptiondetail-back-icon" aria-hidden />
                        {translations.back}
                    </button>
                </div>
                <div className="subscriptiondetail-form-container">
                    {loading ? (
                        <DetailSkeleton />
                    ) : subscription ? (
                        <div className="subscription-detail-info">
                            <div className="subscriptiondetail-top-row">
                                <header className={`subscriptiondetail-hero${!(subscription.ownername || subscription.owneremail) ? ' subscriptiondetail-hero--full' : ''}`}>
                                    <div className="subscriptiondetail-hero-text">
                                        <h2 className="subscriptiondetail-plan-title">
                                            {subscription.planname || '—'}
                                        </h2>
                                        <p className="subscriptiondetail-duration">
                                            <ScheduleOutlinedIcon
                                                className="subscriptiondetail-inline-icon"
                                                aria-hidden
                                            />
                                            {durationText}
                                        </p>
                                    </div>
                                    <span
                                        className={`subscriptiondetail-status-pill subscriptiondetail-status-pill--${statusClass}`}
                                    >
                                        {getStatusTranslation(subscription.status)}
                                    </span>
                                </header>

                                {(subscription.ownername || subscription.owneremail) && (
                                    <section className="subscriptiondetail-owner">
                                        <div className="subscriptiondetail-owner-card">
                                            <div className="subscriptiondetail-owner-body">
                                                <img
                                                    className="subscriptiondetail-owner-image"
                                                    src={subscription.ownerimage || profilePlaceholder}
                                                    alt={subscription.ownername || translations.Owner}
                                                />
                                                <div className="subscriptiondetail-owner-details">
                                                    <span className="subscriptiondetail-owner-name">
                                                        {subscription.ownername || '—'}
                                                    </span>
                                                    {subscription.owneremail && (
                                                        <span className="subscriptiondetail-owner-email">
                                                            {subscription.owneremail}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </section>
                                )}
                            </div>

                            <div className="subscriptiondetail-metrics">
                                <div className="subscriptiondetail-metric-card">
                                    <span className="subscriptiondetail-metric-label">
                                        <CalendarMonthOutlinedIcon
                                            className="subscriptiondetail-metric-icon"
                                            aria-hidden
                                        />
                                        {translations.startdate}
                                    </span>
                                    <span className="subscriptiondetail-metric-value">
                                        {subscription.purchasedAtFormatted || '—'}{' '}
                                        <span className="subscriptiondetail-tz">
                                            {subscription.timezone || ''}
                                        </span>
                                    </span>
                                </div>
                                <div className="subscriptiondetail-metric-card">
                                    <span className="subscriptiondetail-metric-label">
                                        <CalendarMonthOutlinedIcon
                                            className="subscriptiondetail-metric-icon"
                                            aria-hidden
                                        />
                                        {translations.enddate}
                                    </span>
                                    <span className="subscriptiondetail-metric-value">
                                        {subscription.expiredAtFormatted || '—'}{' '}
                                        <span className="subscriptiondetail-tz">
                                            {subscription.timezone || ''}
                                        </span>
                                    </span>
                                </div>

                                {subscription.paymentmethod ? (
                                    <div className="subscriptiondetail-metric-card">
                                        <span className="subscriptiondetail-metric-label">
                                            <PaymentsOutlinedIcon
                                                className="subscriptiondetail-metric-icon"
                                                aria-hidden
                                            />
                                            {translations.paymentmethod}
                                        </span>
                                        <span className="subscriptiondetail-metric-value">
                                            {subscription.paymentmethod}
                                        </span>
                                    </div>
                                ) : null}

                                {subscription.transactionid ? (
                                    <div className="subscriptiondetail-metric-card">
                                        <span className="subscriptiondetail-metric-label">
                                            <ReceiptLongOutlinedIcon
                                                className="subscriptiondetail-metric-icon"
                                                aria-hidden
                                            />
                                            {translations.transactionid}
                                        </span>
                                        <span className="subscriptiondetail-metric-value subscriptiondetail-txid" title={subscription.transactionid}>
                                            {subscription.transactionid}
                                        </span>
                                    </div>
                                ) : null}
                            </div>

                            {planLimitsList && planLimitsList.length > 0 && (
                                <section className="subscriptiondetail-limits-section">
                                    <h3 className="subscriptiondetail-section-title">
                                        {translations.planlimits}
                                    </h3>
                                    <div className="subscriptiondetail-limits-grid">
                                        {planLimitsList.map((limit, index) => (
                                            <div
                                                key={`${limit.page}-${index}`}
                                                className={`subscriptiondetail-limit-tile${limit.isAtLimit ? ' is-full' : ''}`}
                                            >
                                                <div className="subscriptiondetail-limit-tile-head">
                                                    <span className="subscriptiondetail-limit-page">
                                                        {limit.page}
                                                    </span>
                                                    <span className="subscriptiondetail-limit-value">
                                                        {limit.value}
                                                    </span>
                                                </div>
                                                {limit.pct !== null && (
                                                    <div className="subscriptiondetail-limit-bar" aria-hidden="true">
                                                        <span
                                                            className="subscriptiondetail-limit-bar-fill"
                                                            style={{ width: `${limit.pct}%` }}
                                                        />
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </section>
                            )}

                            {activeModules && activeModules.length > 0 && (
                                <section className="subscriptiondetail-modules-section">
                                    <h3 className="subscriptiondetail-section-title">
                                        {translations.moduledetails}
                                    </h3>
                                    <div className="subscriptiondetail-modules-grid">
                                        {activeModules.map((mod) => (
                                            <div key={mod.key} className="subscriptiondetail-module-chip">
                                                <div className="subscriptiondetail-module-chip-left">
                                                    <CheckCircleIcon
                                                        className="subscriptiondetail-module-icon"
                                                        aria-hidden
                                                    />
                                                    <span className="subscriptiondetail-module-name">
                                                        {mod.name}
                                                    </span>
                                                </div>
                                                <span className="subscriptiondetail-module-badge">
                                                    {translations.enabled}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </section>
                            )}

                            {subscription.addons && subscription.addons.length > 0 && (
                                <section className="subscriptiondetail-addons-section">
                                    <h3 className="subscriptiondetail-section-title">
                                        {translations.addondetails}
                                    </h3>
                                    <div className="subscriptiondetail-limits-card">
                                        <ul className="subscriptiondetail-limits-list">
                                            {subscription.addons.map((addon, index) => {
                                                const isLimitAddon = addon.addontype === 'limit';
                                                const pageLabel = addon.pagename
                                                    ? translations[addon.pagename] ||
                                                    translations[addon.pagename.toLowerCase()] ||
                                                    addon.pagename
                                                    : '';
                                                const addonDurationText =
                                                    addon.duration && addon.durationvalue
                                                        ? formatDuration(
                                                            addon.durationvalue,
                                                            addon.duration,
                                                            translations,
                                                        )
                                                        : '';
                                                const addonModules =
                                                    !isLimitAddon && addon.modules
                                                        ? getModuleDefs(translations).filter((mod) =>
                                                            Boolean(addon.modules[mod.key]),
                                                        )
                                                        : [];

                                                const qty = addon.quantity || 1;
                                                const singlePrice = Number(addon.price) || 0;
                                                const lineTotal = singlePrice * qty;

                                                return (
                                                    <li
                                                        key={addon.addonid || addon._id || index}
                                                        className="subscriptiondetail-limit-row subscriptiondetail-addon-row"
                                                    >
                                                        <div className="subscriptiondetail-addon-info">
                                                            <div className="subscriptiondetail-addon-title-row">
                                                                <span className="subscriptiondetail-addon-name">
                                                                    {addon.addonname || '—'}
                                                                </span>
                                                                <span
                                                                    className={`subscriptiondetail-addon-badge ${isLimitAddon ? 'is-limit' : 'is-module'
                                                                        }`}
                                                                >
                                                                    {isLimitAddon
                                                                        ? translations.limitaddon
                                                                        : translations.moduleaddon}
                                                                </span>
                                                            </div>
                                                            <div className="subscriptiondetail-addon-desc">
                                                                {isLimitAddon ? (
                                                                    <span>
                                                                        +{addon.pagelimit} {pageLabel}
                                                                    </span>
                                                                ) : addonModules.length > 0 ? (
                                                                    <span>
                                                                        {addonModules.map((m) => m.name).join(', ')}
                                                                    </span>
                                                                ) : null}
                                                                {addonDurationText && (
                                                                    <span className="subscriptiondetail-addon-meta">
                                                                        {isLimitAddon || addonModules.length > 0 ? ' • ' : ''}{addonDurationText}
                                                                    </span>
                                                                )}
                                                                {qty > 1 && (
                                                                    <span className="subscriptiondetail-addon-meta">
                                                                        {' • '}{translations.quantity}: {qty}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </div>
                                                        <span className="subscriptiondetail-limit-value subscriptiondetail-addon-price">
                                                            {formatMoney(lineTotal)}
                                                        </span>
                                                    </li>
                                                );
                                            })}
                                        </ul>
                                    </div>
                                </section>
                            )}

                            <section className="subscriptiondetail-pricing">
                                <h3 className="subscriptiondetail-section-title">
                                    {translations.paymentdetails}
                                </h3>
                                <div className="subscriptiondetail-pricing-card">
                                    <div className="subscriptiondetail-pricing-row">
                                        <span>{translations.price}</span>
                                        <span>{formatMoney(subscription.price)}</span>
                                    </div>
                                    {discountAmount > 0 && (
                                        <div className="subscriptiondetail-pricing-row">
                                            <span>{translations.discount}</span>
                                            <span className="subscriptiondetail-discount">
                                                -{formatMoney(discountAmount)}
                                            </span>
                                        </div>
                                    )}
                                    {couponDiscountAmount > 0 && (
                                        <div className="subscriptiondetail-pricing-row">
                                            <span>{translations.coupondiscount}</span>
                                            <span className="subscriptiondetail-discount">
                                                -{formatMoney(couponDiscountAmount)}
                                            </span>
                                        </div>
                                    )}
                                    {addonAmount > 0 && (
                                        <div className="subscriptiondetail-pricing-row">
                                            <span>{translations.addonamount}</span>
                                            <span className="subscriptiondetail-addon-amount">
                                                +{formatMoney(addonAmount)}
                                            </span>
                                        </div>
                                    )}
                                    {referralDiscountAmount > 0 && (
                                        <div className="subscriptiondetail-pricing-row">
                                            <span>{translations.referraldiscount}</span>
                                            <span className="subscriptiondetail-discount">
                                                -{formatMoney(referralDiscountAmount)}
                                            </span>
                                        </div>
                                    )}
                                    {(totalDiscountAmount > 0 || addonAmount > 0) && (
                                        <div className="subscriptiondetail-pricing-row">
                                            <span>{translations.amount}</span>
                                            <span>{formatMoney(amountAfterDiscount)}</span>
                                        </div>
                                    )}
                                    {subscription.taxes?.length > 0 && (
                                        <div className="subscriptiondetail-tax-block">
                                            <span className="subscriptiondetail-tax-heading">{translations.tax}</span>
                                            <ul className="subscriptiondetail-tax-list">
                                                {subscription.taxes.map((tax, index) => (
                                                    <li
                                                        key={tax._id || `${tax.taxname}-${index}`}
                                                        className="subscriptiondetail-tax-row"
                                                    >
                                                        <span>
                                                            {tax.taxname}{' '}
                                                            <span className="subscriptiondetail-tax-rate">
                                                                ({formatTaxPrice(tax.price, tax.taxtype, currency)})
                                                            </span>
                                                        </span>
                                                        <span>{formatMoney(getTaxLineAmount(tax))}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}
                                    <div className="subscriptiondetail-pricing-row">
                                        <span>{translations.totaltax}</span>
                                        <span>{formatMoney(totalTaxAmount)}</span>
                                    </div>
                                    <div className="subscriptiondetail-pricing-row subscriptiondetail-pricing-row--total">
                                        <span>{translations.totalamount}</span>
                                        <span>{formatMoney(totalAmount)} {currencyName}</span>
                                    </div>
                                </div>
                            </section>
                        </div>
                    ) : (
                        <div className="no-data">
                            <p>{translations.nodatafound}</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    </>);
};

export default SubscriptionDetail;
