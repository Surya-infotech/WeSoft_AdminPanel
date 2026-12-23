import { useEffect, useState, useMemo } from 'react';
import { useLocation, useNavigate } from "react-router-dom";
import "../../Scss/Main/Branch/branch.scss";
import AlertMessage from '../Custom/AlertMessage';
import WarningModal from '../Custom/WarningModal';
import SearchInput from '../Custom/SearchInput';
import ExportButton from '../Custom/ExportButton';
import Dropdown from '../../Components/Dropdown/Dropdown';
import { useLanguage } from "../../Context/LanguageContext";
import { exportTableData } from "../../utils/exportTableData";
import GetBranch from '../../Components/Main/Branch/GetBranch';

const Branch = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { translations } = useLanguage();
    const [alertMessage, setAlertMessage] = useState("");
    const [warningMessage, setWarningMessage] = useState("");
    const [searchValue, setSearchValue] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [exportLoading, setExportLoading] = useState(false);

    useEffect(() => {
        if (translations.Branches) document.title = translations.Branches;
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
            const response = await fetch(`${adminPanelBackendPath}/Main/GetAllBranches?${queryString}`, {
                method: "GET",
                headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "x-user": "admin" },
            });
            const data = await response.json();
            const branches = Array.isArray(data?.data) ? data.data : (Array.isArray(data) ? data : []);
            const title = translations.Branches;
            const headers = [
                translations.Branches,
                translations.Business,
                translations.operationalStatus,
                translations.Phone,
                translations.City,
            ];
            const rows = branches.map((branch) => {
                const opStatus = branch.operationalStatus?.isLive
                    ? translations.liveposactive
                    : branch.operationalStatus?.status === "Shift Closed"
                        ? translations.shiftclosed
                        : (branch.operationalStatus?.status || translations.offline);
                return [
                    branch.branchname || "",
                    branch.businessname || "",
                    opStatus,
                    branch.phone || "",
                    branch.cityname || "",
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

    return (<>
        <div className="Branch-container">
            <div className="branch-container">
                <h6 className="branch-headingname">{translations.Branches}</h6>
                <div className="branch-form-container">
                    {alertMessage && <AlertMessage message={alertMessage} onClose={() => setAlertMessage("")} />}
                    {warningMessage && <WarningModal message={warningMessage} onClose={() => setWarningMessage("")} />}
                    <div className="branch-header">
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
                    <GetBranch searchValue={searchValue} statusFilter={statusFilter} />
                </div>
            </div>
        </div>
    </>);
};

export default Branch;
