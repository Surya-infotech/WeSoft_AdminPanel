import { useEffect, useState, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useLanguage } from '../../Context/LanguageContext';
import AlertMessage from '../Custom/AlertMessage';
import WarningModal from '../Custom/WarningModal';
import SearchInput from '../Custom/SearchInput';
import ExportButton from '../Custom/ExportButton';
import Dropdown from '../../Components/Dropdown/Dropdown';
import GetAuditLogs from '../../Components/System/AuditLogs/GetAuditLogs';
import { exportTableData } from '../../utils/exportTableData';
import { getAuditCategoryLabel, getAuditCategoryOptions } from '../../utils/auditCategoryHelpers';
import '../../Scss/System/AuditLogs/auditlogs.scss';

const AuditLogs = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { translations } = useLanguage();

    const [alertMessage, setAlertMessage] = useState('');
    const [warningMessage, setWarningMessage] = useState('');
    const [searchValue, setSearchValue] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('All');
    const [exportLoading, setExportLoading] = useState(false);

    useEffect(() => {
        document.title = `${translations.AuditLogs} | SavoryOps`;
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

    const categoryOptions = useMemo(() => getAuditCategoryOptions(translations), [translations]);

    const handleExport = async (format) => {
        setExportLoading(true);
        try {
            const params = { all: 'true' };
            if (searchValue?.trim()) params.search = searchValue.trim();
            if (selectedCategory !== 'All') params.category = selectedCategory;

            const adminPanelBackendPath = import.meta.env.VITE_BACKEND_URL;
            const tokenname = import.meta.env.VITE_AdminTOKEN_NAME;
            const token = localStorage.getItem(tokenname);
            const queryEntries = Object.entries(params).filter(([, v]) => v !== undefined && v !== '');
            const queryString = new URLSearchParams(queryEntries).toString();
            const res = await fetch(`${adminPanelBackendPath}/System/GetAuditLogs?${queryString}`, {
                method: 'GET',
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json',
                    'x-user': 'admin',
                },
            });
            const response = await res.json();
            const logs = Array.isArray(response?.data)
                ? response.data
                : (Array.isArray(response) ? response : []);

            const title = translations.AuditLogs;
            const headers = [
                translations.auditid,
                translations.createdAt,
                translations.action,
                translations.Category,
                translations.status,
                translations.PerformedBy,
                translations.emailaddress,
                translations.ipaddress,
                translations.TargetResource,
                translations.Description,
            ];

            const rows = logs.map((log) => [
                log.auditId || '',
                log.createdAtFormatted || log.createdAt || '',
                log.action || '',
                getAuditCategoryLabel(log.category, translations),
                log.status === 'failed' ? translations.failed : translations.success,
                log.performedBy?.adminName || translations.superadmin,
                log.performedBy?.adminEmail || '',
                log.performedBy?.ipAddress || '',
                log.targetResource?.resourceName || log.targetResource?.resourceType || '',
                log.description || '',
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
        <div className="AuditLogs-container">
            <div className="auditlogs-container">
                <h6 className="auditlogs-headingname">{translations.AuditLogs}</h6>
                <div className="auditlogs-form-container">
                    {alertMessage && <AlertMessage message={alertMessage} onClose={() => setAlertMessage('')} />}
                    {warningMessage && <WarningModal message={warningMessage} onClose={() => setWarningMessage('')} />}

                    <div className="auditlogs-header">
                        <div className="search-filter-wrapper">
                            <SearchInput
                                placeholder={translations.searchPlaceholder}
                                value={searchValue}
                                onChange={(e) => setSearchValue(e.target.value)}
                            />

                            {/* Category Dropdown */}
                            <Dropdown
                                selectedValue={selectedCategory}
                                onValueChange={(val) => setSelectedCategory(val)}
                                options={categoryOptions}
                                labelKey="label"
                                valueKey="value"
                                placeholder={translations.allcategories}
                                showSearch={false}
                            />
                        </div>

                        {/* Standard Export Button */}
                        <ExportButton onExport={handleExport} disabled={exportLoading} />
                    </div>

                    <GetAuditLogs
                        searchValue={searchValue}
                        selectedCategory={selectedCategory}
                    />
                </div>
            </div>
        </div>
    );
};

export default AuditLogs;