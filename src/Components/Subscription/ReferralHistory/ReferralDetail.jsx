import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import LoyaltyIcon from '@mui/icons-material/Loyalty';
import RedeemIcon from '@mui/icons-material/Redeem';
import StarsIcon from '@mui/icons-material/Stars';
import { Tooltip } from '@mui/material';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from "react-router-dom";
import { useLanguage } from '../../../Context/LanguageContext';
import { useAuth } from '../../../Middleware/Auth';
import AlertMessage from '../../../Pages/Custom/AlertMessage';
import DetailSkeleton from '../../../Pages/Custom/DetailSkeleton';
import Pagination from '../../../Pages/Custom/Pagination';
import WarningModal from '../../../Pages/Custom/WarningModal';
import '../../../Scss/Subscription/ReferralHistory/referraldetails.scss';
import profilePlaceholder from '../../../assets/profile-placeholder.png';
import CheckToken from '../../../utils/CheckToken';
import HandleUnauthorized from '../../../utils/HandleUnauthorized';

const ReferralDetail = () => {
    const { translations } = useLanguage();
    const navigate = useNavigate();
    const { ownerId } = useParams();
    const { logoutUser } = useAuth();
    const [alertMessage, setAlertMessage] = useState("");
    const [warningMessage, setWarningMessage] = useState("");
    const [showWarning, setShowWarning] = useState(false);
    const [loading, setLoading] = useState(true);
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [referralData, setReferralData] = useState({
        ownername: '',
        email: '',
        profileurl: '',
        referralcode: '',
        pointsPerReferral: 0,
        totalreferralpoint: 0,
        redeemedpoint: 0,
        referralpoint: 0,
        referraldetails: [],
    });
    const tokenname = import.meta.env.VITE_AdminTOKEN_NAME;
    const token = localStorage.getItem(tokenname);
    const adminPanelBackendPath = import.meta.env.VITE_BACKEND_URL;

    useEffect(() => {
        if (translations.referraldetails) document.title = translations.referraldetails;
    }, [translations]);

    const getStatusLabel = useCallback(
        (status) => {
            const map = {
                Pending: translations.pending,
                Credit: translations.referralstatuscredit,
                Redeemed: translations.referralstatusredeemed,
            };
            return map[status] || status;
        },
        [translations],
    );

    const getStatusClass = (status) => {
        const key = (status || '').toLowerCase();
        if (key === 'pending') return 'status-pending';
        if (key === 'credit') return 'status-credit';
        if (key === 'redeemed') return 'status-redeemed';
        return 'status-default';
    };

    const statCards = useMemo(
        () => [
            {
                key: 'total-points',
                label: translations.totalreferralpoints,
                value: referralData.totalreferralpoint,
                Icon: StarsIcon,
            },
            {
                key: 'redeemed',
                label: translations.redeemedpoints,
                value: referralData.redeemedpoint,
                Icon: RedeemIcon,
            },
            {
                key: 'available',
                label: translations.availablereferralpoints,
                value: referralData.referralpoint,
                Icon: AccountBalanceWalletIcon,
                highlight: true,
            },
            {
                key: 'per-referral',
                label: translations.pointsperreferral,
                value: referralData.pointsPerReferral,
                Icon: LoyaltyIcon,
            },
        ],
        [translations, referralData],
    );

    useEffect(() => {
        if (!CheckToken(token, logoutUser, navigate)) return;

        const fetchReferralDetails = async () => {
            try {
                setLoading(true);
                const response = await fetch(`${adminPanelBackendPath}/Subscription/GetReferralDetails/${ownerId}`, {
                    method: 'GET',
                    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "x-user": "admin" },
                });
                const result = await response.json();
                if (HandleUnauthorized(result, logoutUser, navigate)) return;

                if (response.ok) {
                    setCurrentPage(1);
                    setReferralData({
                        ownername: result.ownername || '',
                        email: result.email || '',
                        profileurl: result.profileurl || '',
                        referralcode: result.referralcode || '',
                        pointsPerReferral: result.pointsPerReferral ?? 0,
                        totalreferralpoint: result.totalreferralpoint ?? 0,
                        redeemedpoint: result.redeemedpoint ?? 0,
                        referralpoint: result.referralpoint ?? 0,
                        referraldetails: Array.isArray(result.referraldetails) ? result.referraldetails : [],
                    });
                }
                else {
                    const errorMessages = {
                        "Owner not found": translations.ownernotfound,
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

        fetchReferralDetails();
    }, [navigate, ownerId, logoutUser, adminPanelBackendPath, translations, token]);

    const handleCopyReferralCode = async (e) => {
        e.preventDefault();
        e.stopPropagation();
        const code = referralData.referralcode?.trim();
        if (!code) return;
        try {
            await navigator.clipboard.writeText(code);
            setAlertMessage(translations.referralcodecopied);
        } catch {
            setWarningMessage(translations.clipboardcopyfailed);
            setShowWarning(true);
        }
    };

    const totalRecords = referralData.referraldetails.length;
    const totalPages = Math.ceil(totalRecords / pageSize) || 1;
    const visibleReferrals = referralData.referraldetails.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize,
    );

    return (
        <>
            {alertMessage && <AlertMessage message={alertMessage} onClose={() => setAlertMessage("")} />}
            {showWarning && <WarningModal message={warningMessage} onClose={() => setShowWarning(false)} />}
            <div className="Referral-container">
                <div className="referral-container">
                    <div className="referraldetail-page-head">
                        <h6 className="referral-headingname">{translations.referraldetails}</h6>
                        <button
                            type="button"
                            className="referraldetail-back"
                            onClick={() => navigate("/Reports/ReferralHistory")}
                        >
                            <ArrowBackIcon className="referraldetail-back-icon" aria-hidden />
                            {translations.back}
                        </button>
                    </div>
                    <div className="referral-form-container">
                        {loading ? (
                            <DetailSkeleton />
                        ) : (
                            <>
                                <div className="referral-top-row">
                                    <div className="referral-owner-card">
                                        <img
                                            className="referral-owner-image"
                                            src={referralData.profileurl || profilePlaceholder}
                                            alt={referralData.ownername || ''}
                                        />
                                        <div className="referral-owner-details">
                                            <span className="referral-owner-name">{referralData.ownername || '—'}</span>
                                            <span className="referral-owner-email">{referralData.email || '—'}</span>
                                        </div>
                                    </div>

                                    <div className="referral-code-hero">
                                        <span className="referral-code-hero__badge">{translations.referralcode}</span>
                                        <div className="referral-code-hero__body">
                                            <span className="referral-code-value" id="referralCode">
                                                {referralData.referralcode || '—'}
                                            </span>
                                            <Tooltip title={translations.copycode} arrow placement="top">
                                                <button
                                                    type="button"
                                                    className="referral-copy-btn"
                                                    onClick={handleCopyReferralCode}
                                                    disabled={!referralData.referralcode}
                                                    aria-label={translations.copycode}
                                                >
                                                    <ContentCopyIcon fontSize="small" aria-hidden />
                                                </button>
                                            </Tooltip>
                                        </div>
                                    </div>
                                </div>

                                <div className="referral-stats-grid">
                                    {statCards.map(({ key, label, value, Icon, highlight }) => (
                                        <div
                                            key={key}
                                            className={`referral-stat-card${highlight ? ' referral-stat-card--highlight' : ''}`}
                                        >
                                            <div className="referral-stat-card__icon-wrap">
                                                <Icon className="referral-stat-card__icon" aria-hidden />
                                            </div>
                                            <div className="referral-stat-card__content">
                                                <span className="referral-stat-label">{label}</span>
                                                <span className="referral-stat-value">{value}</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                <h6 className="referral-history-heading">{translations.referralhistory}</h6>
                                <div className="tablediv">
                                    <table className="referraltable">
                                        <thead>
                                            <tr>
                                                <th>{translations.referredowner}</th>
                                                <th>{translations.Email}</th>
                                                <th>{translations.referralpoints}</th>
                                                <th>{translations.referralstatus}</th>
                                                <th>{translations.referraldate}</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {visibleReferrals.length > 0 ? (
                                                visibleReferrals.map((row, index) => (
                                                    <tr key={`${row.referralownerid}-${row.createdAt}-${index}`}>
                                                        <td>{row.referredOwnerName || '—'}</td>
                                                        <td>{row.referredOwnerEmail || '—'}</td>
                                                        <td>{row.referralpoint}</td>
                                                        <td>
                                                            <span className={`status-badge ${getStatusClass(row.status)}`}>
                                                                {getStatusLabel(row.status)}
                                                            </span>
                                                        </td>
                                                        <td>{row.createdAt || '—'}</td>
                                                    </tr>
                                                ))
                                            ) : (
                                                <tr>
                                                    <td colSpan={5}>{translations.noreferralsyet}</td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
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
                            </>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
};

export default ReferralDetail;