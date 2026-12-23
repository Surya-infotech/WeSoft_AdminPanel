import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from "react-router-dom";
import AlertMessage from '../Custom/AlertMessage';
import WarningModal from '../Custom/WarningModal';
import SearchInput from '../Custom/SearchInput';
import ExportButton from '../Custom/ExportButton';
import { exportTableData } from '../../utils/exportTableData';
import { useLanguage } from '../../Context/LanguageContext';
import "../../Scss/Subscription/ReferralHistory/referralhistory.scss";
import GetReferralHistory from '../../Components/Subscription/ReferralHistory/GetReferralHistory';

const ReferralHistory = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { translations } = useLanguage();
    const [alertMessage, setAlertMessage] = useState("");
    const [warningMessage, setWarningMessage] = useState("");
    const [searchValue, setSearchValue] = useState("");
    const [exportLoading, setExportLoading] = useState(false);

    useEffect(() => {
        if (translations.referralhistory) document.title = translations.referralhistory;
    }, [translations]);

    useEffect(() => {
        if (location.state?.message) {
            setAlertMessage(location.state.message);
            navigate(location.pathname, { replace: true });
        }
    }, [location, navigate]);

    useEffect(() => {
        if (location.state?.warning) {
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

            const queryString = queryParams.toString();
            const response = await fetch(`${adminPanelBackendPath}/Subscription/GetReferralHistory?${queryString}`, {
                method: "GET",
                headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "x-user": "admin" },
            });
            const data = await response.json();
            const referralHistory = Array.isArray(data?.referralHistory)
                ? data.referralHistory
                : (Array.isArray(data?.data) ? data.data : (Array.isArray(data) ? data : []));

            const title = translations.referralhistory;
            const headers = [
                translations.Owner,
                translations.Email,
                translations.totalreferralpoints,
                translations.redeemedpoints,
                translations.availablereferralpoints,
                translations.totalreferrals,
            ];
            const rows = referralHistory.map((row) => [
                row.ownername || "-",
                row.email || "-",
                row.totalreferralpoint ?? 0,
                row.redeemedpoint ?? 0,
                row.referralpoint ?? 0,
                row.referralcount ?? 0,
            ]);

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
        <div className="ReferralHistory-container">
            <div className="referralhistory-container">
                <h6 className="referralhistory-headingname">{translations.referralhistory}</h6>
                <div className="referralhistory-form-container">
                    {alertMessage && <AlertMessage message={alertMessage} onClose={() => setAlertMessage("")} />}
                    {warningMessage && <WarningModal message={warningMessage} onClose={() => setWarningMessage("")} />}
                    <div className="referralhistory-header">
                        <SearchInput
                            placeholder={translations.searchPlaceholder}
                            value={searchValue}
                            onChange={(e) => setSearchValue(e.target.value)}
                        />
                        <ExportButton onExport={handleExport} disabled={exportLoading} />
                    </div>
                    <GetReferralHistory searchValue={searchValue} />
                </div>
            </div>
        </div>
    );
};

export default ReferralHistory;