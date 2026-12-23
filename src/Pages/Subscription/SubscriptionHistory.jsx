import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from "react-router-dom";
import AlertMessage from '../Custom/AlertMessage';
import WarningModal from '../Custom/WarningModal';
import SearchInput from '../Custom/SearchInput';
import ExportButton from '../Custom/ExportButton';
import Dropdown from '../../Components/Dropdown/Dropdown';
import { useLanguage } from '../../Context/LanguageContext';
import { useAuth } from '../../Middleware/Auth';
import CheckToken from '../../utils/CheckToken';
import HandleUnauthorized from '../../utils/HandleUnauthorized';
import { exportTableData } from '../../utils/exportTableData';
import { formatPlanPrice } from '../../utils/CurrencyFormatter';
import { getDurationText } from '../../utils/DurationFormatter';
import "../../Scss/Subscription/SubscriptionHistory/subscriptionhistory.scss";
import GetSubscriptionHistory from '../../Components/Subscription/SubscriptionHistory/GetSubscriptionHistory';
import { useFiscalYear } from '../../Context/FiscalYearContext';

const SubscriptionHistory = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { logoutUser } = useAuth();
    const { translations } = useLanguage();
    const { fiscalYears, selectedFiscalYear } = useFiscalYear();
    const adminPanelBackendPath = import.meta.env.VITE_BACKEND_URL;
    const tokenname = import.meta.env.VITE_AdminTOKEN_NAME;
    const token = localStorage.getItem(tokenname);
    const [alertMessage, setAlertMessage] = useState("");
    const [warningMessage, setWarningMessage] = useState("");
    const [searchValue, setSearchValue] = useState("");
    const [filterType, setFilterType] = useState('all');
    const [exportLoading, setExportLoading] = useState(false);

    useEffect(() => {
        if (translations.Subscriptionhistory) document.title = translations.Subscriptionhistory;
    }, [translations]);

    useEffect(() => {
        if (location.state && location.state.message) {
            setAlertMessage(location.state.message);
            navigate(location.pathname, { replace: true });
        }
    }, [location, navigate]);

    useEffect(() => {
        if (location.state && location.state.warning) {
            setWarningMessage(location.state.warning);
            navigate(location.pathname, { replace: true });
        }
    }, [location, navigate]);

    const handleAddNewClick = () => navigate('/Reports/AddSubscription');

    const handleExport = async (format) => {
        if (!CheckToken(token, logoutUser, navigate)) return;
        if (!selectedFiscalYear) {
            setWarningMessage(translations.selectfiscalyear);
            return;
        }

        setExportLoading(true);
        try {
            const queryParams = new URLSearchParams();
            queryParams.set("all", "true");
            if (searchValue?.trim()) queryParams.set("search", searchValue.trim());
            if (filterType && filterType !== 'all') queryParams.set("filterType", filterType);

            const response = await fetch(`${adminPanelBackendPath}/Subscription/GetAllSubscriptionHistory/${selectedFiscalYear}?${queryParams.toString()}`, {
                method: "GET",
                headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "x-user": "admin" },
            });
            const data = await response.json();
            if (HandleUnauthorized(data, logoutUser, navigate)) {
                setExportLoading(false);
                return;
            }
            if (!response.ok) {
                const errorMessages = {
                    "Fiscal year not found": translations.fiscalyearnotfound,
                    "Server error": translations.servererror,
                };
                setWarningMessage(errorMessages[data.message] || translations.servererror);
                setExportLoading(false);
                return;
            }

            let historyList = Array.isArray(data.subscriptionHistory)
                ? data.subscriptionHistory
                : (Array.isArray(data) ? data : []);
            const currency = data.currency || null;

            // Apply tab filter if active
            if (filterType === 'paid') {
                historyList = historyList.filter((item) => {
                    const type = (item?.plantype || "").toLowerCase();
                    return type !== "free" && type !== "limited";
                });
            } else if (filterType === 'free') {
                historyList = historyList.filter((item) => {
                    const type = (item?.plantype || "").toLowerCase();
                    return type === "free" || type === "limited";
                });
            } else if (filterType === 'expiring') {
                historyList = historyList.filter((item) => {
                    if (item?.isExpiringSoon === true) return true;
                    if (String(item?.status || "").toLowerCase() !== "active") return false;
                    if (!item?.expiredAt) return false;
                    const days = Math.ceil((new Date(item.expiredAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
                    return days > 0 && days <= 7;
                });
            }

            // Apply search filter if active
            if (searchValue && searchValue.trim()) {
                const searchLower = searchValue.trim().toLowerCase();
                historyList = historyList.filter((history) =>
                    Object.values(history).some((value) =>
                        value?.toString().toLowerCase().includes(searchLower)
                    )
                );
            }

            const fiscalYearLabel = fiscalYears.find((year) => year.fiscalyearid === selectedFiscalYear)?.fiscalyear || "";
            const title = `${translations.Subscriptionhistory}${fiscalYearLabel ? ` (${fiscalYearLabel})` : ""}`;
            const headers = [
                translations.Owner,
                translations.Email,
                translations.Plan,
                translations.plantype,
                translations.duration,
                translations.startdate,
                translations.enddate,
                translations.totalamount,
                translations.status,
            ];

            const getStatusText = (status) => {
                const statusMap = {
                    "active": translations.active,
                    "expired": translations.expired,
                    "cancelled": translations.cancelled,
                };
                return statusMap[status] || status || "-";
            };

            const isFreePlan = (history) => {
                const type = (history?.plantype || "").toLowerCase();
                return type === "free" || type === "limited";
            };

            const rows = historyList.map((history) => {
                const totalAmount = history.totalamount ?? 0;
                const formattedPrice = formatPlanPrice(totalAmount, currency);
                const durationLabel = history.durationvalue
                    ? `${history.durationvalue} ${getDurationText(history.durationvalue, history.duration, translations)}`
                    : "-";

                return [
                    history.ownername || "-",
                    history.owneremail || "-",
                    history.planname || "-",
                    isFreePlan(history) ? translations.Free : translations.Paid,
                    durationLabel,
                    history.purchasedAtFormatted || "-",
                    history.expiredAtFormatted || "-",
                    formattedPrice,
                    getStatusText(history.status),
                ];
            });

            exportTableData({
                format,
                title,
                headers,
                rows,
            });
        } catch {
            setWarningMessage(translations.servererror);
        } finally {
            setExportLoading(false);
        }
    };

    const filterOptions = useMemo(() => [
        { value: 'all', label: translations.all },
        { value: 'paid', label: translations.Paid },
        { value: 'free', label: translations.activefree },
        { value: 'expiring', label: translations.expiringsoon },
    ], [translations]);

    return (<>
        <div className="SubscriptionHistory-container">
            <div className="subscriptionhistory-container">
                <h6 className="subscriptionhistory-headingname">{translations.Subscriptionhistory}</h6>
                <div className="subscriptionhistory-form-container">
                    {alertMessage && <AlertMessage message={alertMessage} onClose={() => setAlertMessage("")} />}
                    {warningMessage && <WarningModal message={warningMessage} onClose={() => setWarningMessage("")} />}
                    <div className="subscriptionhistory-header">
                        <div className="search-filter-wrapper">
                            <SearchInput
                                placeholder={translations.searchPlaceholder}
                                value={searchValue}
                                onChange={(e) => setSearchValue(e.target.value)}
                            />
                            <Dropdown
                                selectedValue={filterType}
                                onValueChange={(val) => setFilterType(val)}
                                options={filterOptions}
                                labelKey="label"
                                valueKey="value"
                                placeholder={translations.all}
                                showSearch={false}
                            />
                        </div>
                        <button type="button" className="add-new-btn" onClick={handleAddNewClick}>{translations.addNew}</button>
                        <ExportButton onExport={handleExport} disabled={exportLoading} />
                    </div>
                    <GetSubscriptionHistory
                        searchValue={searchValue}
                        selectedFiscalYear={selectedFiscalYear}
                        filterType={filterType}
                        setFilterType={setFilterType}
                    />
                </div>
            </div>
        </div>
    </>);
};

export default SubscriptionHistory;