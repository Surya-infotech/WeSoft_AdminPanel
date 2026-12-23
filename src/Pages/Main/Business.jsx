import { useEffect, useState, useMemo } from 'react';
import { useLocation, useNavigate } from "react-router-dom";
import "../../Scss/Main/Business/business.scss";
import AlertMessage from '../Custom/AlertMessage';
import WarningModal from '../Custom/WarningModal';
import SearchInput from '../Custom/SearchInput';
import ExportButton from '../Custom/ExportButton';
import Dropdown from '../../Components/Dropdown/Dropdown';
import { useLanguage } from "../../Context/LanguageContext";
import { exportTableData } from "../../utils/exportTableData";
import { getLifecycleStageLabel } from "../../utils/lifecycleStageHelpers";
import GetBusiness from '../../Components/Main/Business/GetBusiness';

const Business = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { translations } = useLanguage();
    const websiteDomain = (import.meta.env.VITE_WEBSITE_DOMAIN || "").replace(/^\.+/, "");
    const [alertMessage, setAlertMessage] = useState("");
    const [warningMessage, setWarningMessage] = useState("");
    const [searchValue, setSearchValue] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [exportLoading, setExportLoading] = useState(false);

    useEffect(() => {
        if (translations.Business) document.title = translations.Business;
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

    const statusOptions = useMemo(() => [
        { value: "all", label: translations.allstatuses },
        { value: "Active", label: translations.active },
        { value: "Trial", label: translations.trial },
        { value: "Grace Period", label: translations.graceperiod },
        { value: "Suspended", label: translations.suspended },
        { value: "Cancelled", label: translations.cancelled },
        { value: "Archived", label: translations.archived },
    ], [translations]);

    const handleExport = async (format) => {
        const adminPanelBackendPath = import.meta.env.VITE_BACKEND_URL;
        const tokenname = import.meta.env.VITE_AdminTOKEN_NAME;
        const token = localStorage.getItem(tokenname);
        setExportLoading(true);
        try {
            const queryParams = new URLSearchParams();
            queryParams.set("all", "true");
            if (searchValue?.trim()) queryParams.set("search", searchValue.trim());
            if (statusFilter && statusFilter !== "all") queryParams.set("status", statusFilter);

            const queryString = queryParams.toString();
            const response = await fetch(`${adminPanelBackendPath}/Main/GetAllBusinesses?${queryString}`, {
                method: "GET",
                headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "x-user": "admin" },
            });
            const data = await response.json();
            const businesses = Array.isArray(data?.data) ? data.data : (Array.isArray(data) ? data : []);
            const title = translations.Business;
            const headers = [
                translations.Business,
                translations.Owner,
                translations.website,
                translations.lifecycleStage,
                translations.onboarding,
            ];
            const rows = businesses.map((business) => [
                business.businessname || "",
                business.ownername || "",
                business.subdomain && websiteDomain ? `${business.subdomain}.${websiteDomain}` : (business.subdomain || "-"),
                getLifecycleStageLabel(business.lifecycleStage || (business.status ? "Active" : "Suspended"), translations),
                `${business.onboardingScore !== undefined ? business.onboardingScore : (business.status ? 100 : 50)}%`,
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

    return (<>
        <div className="Business-container">
            <div className="business-container">
                <h6 className="business-headingname">{translations.Business}</h6>
                <div className="business-form-container">
                    {alertMessage && <AlertMessage message={alertMessage} onClose={() => setAlertMessage("")} />}
                    {warningMessage && <WarningModal message={warningMessage} onClose={() => setWarningMessage("")} />}
                    <div className="business-header">
                        <div className="search-filter-wrapper">
                            <SearchInput
                                placeholder={translations.searchPlaceholder}
                                value={searchValue}
                                onChange={(e) => setSearchValue(e.target.value)}
                            />
                            <Dropdown
                                selectedValue={statusFilter}
                                onValueChange={(val) => setStatusFilter(val)}
                                options={statusOptions}
                                labelKey="label"
                                valueKey="value"
                                placeholder={translations.status}
                                showSearch={false}
                            />
                        </div>
                        <ExportButton onExport={handleExport} disabled={exportLoading} />
                    </div>
                    <GetBusiness searchValue={searchValue} statusFilter={statusFilter} />
                </div>
            </div>
        </div>
    </>);
};

export default Business;