import { useEffect, useState, useMemo } from 'react';
import { useLocation, useNavigate } from "react-router-dom";
import "../../Scss/Users/Owner/Owner.scss";
import AlertMessage from '../Custom/AlertMessage';
import WarningModal from '../Custom/WarningModal';
import SearchInput from '../Custom/SearchInput';
import ExportButton from '../Custom/ExportButton';
import Dropdown from '../../Components/Dropdown/Dropdown';
import { useLanguage } from "../../Context/LanguageContext";
import { exportTableData } from "../../utils/exportTableData";
import GetOwner from '../../Components/Users/Owner/GetOwner';

const Owner = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { translations } = useLanguage();
    const [alertMessage, setAlertMessage] = useState("");
    const [warningMessage, setWarningMessage] = useState("");
    const [searchValue, setSearchValue] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [exportLoading, setExportLoading] = useState(false);

    useEffect(() => {
        if (translations.Owner) document.title = translations.Owner;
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
        { value: "all", label: translations.all },
        { value: "true", label: translations.active },
        { value: "false", label: translations.inactive },
    ], [translations]);

    const formatStatus = (status) => (status ? translations.active : translations.inactive);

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
            const response = await fetch(`${adminPanelBackendPath}/Users/GetOwners?${queryString}`, {
                method: "GET",
                headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "x-user": "admin" },
            });
            const data = await response.json();
            const owners = Array.isArray(data?.data) ? data.data : (Array.isArray(data) ? data : []);
            const title = translations.Owner;
            const headers = [
                translations.Owner,
                translations.Email,
                translations.Phone,
                translations.status,
            ];
            const rows = owners.map((owner) => [
                `${owner.ownerfirstname || ""} ${owner.ownerlastname || ""}`.trim(),
                owner.email || "-",
                owner.phone || "-",
                formatStatus(owner.status),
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
        <div className="Owner-container">
            <div className="owner-container">
                <h6 className="owner-headingname">{translations.Owner}</h6>
                <div className="owner-form-container">
                    {alertMessage && <AlertMessage message={alertMessage} onClose={() => setAlertMessage("")} />}
                    {warningMessage && <WarningModal message={warningMessage} onClose={() => setWarningMessage("")} />}
                    <div className="owner-header">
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
                    <GetOwner searchValue={searchValue} statusFilter={statusFilter} />
                </div>
            </div>
        </div>
    </>);
};

export default Owner;
