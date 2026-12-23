import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useLanguage } from '../../Context/LanguageContext';
import GetSubscribers from '../../Components/System/Subscribers/GetSubscribers';
import AlertMessage from '../Custom/AlertMessage';
import WarningModal from '../Custom/WarningModal';
import SearchInput from '../Custom/SearchInput';
import ExportButton from '../Custom/ExportButton';
import Dropdown from '../../Components/Dropdown/Dropdown';
import MailOutlineIcon from '@mui/icons-material/MailOutline';
import { exportTableData } from '../../utils/exportTableData';
import "../../Scss/System/Subscribers/subscribers.scss";

const Subscribers = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { translations } = useLanguage();
    const [alertMessage, setAlertMessage] = useState("");
    const [warningMessage, setWarningMessage] = useState("");
    const [searchValue, setSearchValue] = useState("");
    const [filterStatus, setFilterStatus] = useState('all');
    const [exportLoading, setExportLoading] = useState(false);
    const [emailAllTrigger, setEmailAllTrigger] = useState(0);

    const statusOptions = useMemo(() => [
        { value: 'all', label: translations.all },
        { value: 'Subscribed', label: translations.subscribed },
        { value: 'Unsubscribed', label: translations.unsubscribed },
    ], [translations]);

    useEffect(() => {
        if (translations.Subscribers) document.title = translations.Subscribers;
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

    const handleExport = async (format) => {
        const adminPanelBackendPath = import.meta.env.VITE_BACKEND_URL;
        const tokenname = import.meta.env.VITE_AdminTOKEN_NAME;
        const token = localStorage.getItem(tokenname);
        setExportLoading(true);
        try {
            const queryParams = new URLSearchParams();
            queryParams.set("all", "true");
            if (searchValue?.trim()) queryParams.set("search", searchValue.trim());
            if (filterStatus && filterStatus !== 'all') queryParams.set("status", filterStatus);

            const queryString = queryParams.toString();
            const response = await fetch(`${adminPanelBackendPath}/System/GetSubscribers?${queryString}`, {
                method: "GET",
                headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "x-user": "admin" },
            });
            const data = await response.json();
            const subscribers = Array.isArray(data?.data) ? data.data : (Array.isArray(data) ? data : []);
            const title = translations.Subscribers;
            const headers = [
                translations.Email,
                translations.Source,
                translations.status,
                translations.SubscriptionDate,
            ];
            const rows = subscribers.map((subscriber) => {
                const isSubscribed = (subscriber.status || 'Subscribed').toLowerCase() === 'subscribed';
                return [
                    subscriber.email || "-",
                    subscriber.source || translations.website,
                    isSubscribed ? translations.subscribed : translations.unsubscribed,
                    subscriber.createdAt || "-",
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

    return (
        <div className="Subscribers-container">
            <div className="subscribers-container">
                <h6 className="subscribers-headingname">{translations.Subscribers}</h6>
                <div className="subscribers-form-container">
                    {alertMessage && <AlertMessage message={alertMessage} onClose={() => setAlertMessage("")} />}
                    {warningMessage && <WarningModal message={warningMessage} onClose={() => setWarningMessage("")} />}
                    <div className="subscribers-header">
                        <div className="search-filter-wrapper">
                            <SearchInput
                                placeholder={translations.searchPlaceholder}
                                value={searchValue}
                                onChange={(e) => setSearchValue(e.target.value)}
                            />
                            <Dropdown
                                selectedValue={filterStatus}
                                onValueChange={(val) => setFilterStatus(val)}
                                options={statusOptions}
                                labelKey="label"
                                valueKey="value"
                                placeholder={translations.all}
                                showSearch={false}
                            />
                        </div>
                        <button
                            type="button"
                            className="btn-email-all"
                            onClick={() => setEmailAllTrigger((prev) => prev + 1)}
                            title={translations.broadcastemailsubscribers}
                        >
                            <MailOutlineIcon fontSize="small" />
                            <span>{translations.EmailAll}</span>
                        </button>
                        <ExportButton onExport={handleExport} disabled={exportLoading} />
                    </div>
                    <GetSubscribers
                        searchValue={searchValue}
                        filterStatus={filterStatus}
                        emailAllTrigger={emailAllTrigger}
                    />
                </div>
            </div>
        </div>
    );
};

export default Subscribers;
