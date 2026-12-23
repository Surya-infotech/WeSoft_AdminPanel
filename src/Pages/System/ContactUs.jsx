import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useLanguage } from '../../Context/LanguageContext';
import GetContactUs from '../../Components/System/ContactUs/GetContactUs';
import AlertMessage from '../Custom/AlertMessage';
import WarningModal from '../Custom/WarningModal';
import "../../Scss/System/ContactUs/contactus.scss";
import SearchInput from '../Custom/SearchInput';
import ExportButton from '../Custom/ExportButton';
import MailOutlineIcon from '@mui/icons-material/MailOutline';
import { exportTableData } from '../../utils/exportTableData';

const ContactUs = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { translations } = useLanguage();
    const [alertMessage, setAlertMessage] = useState("");
    const [warningMessage, setWarningMessage] = useState("");
    const [searchValue, setSearchValue] = useState("");
    const [exportLoading, setExportLoading] = useState(false);
    const [emailAllTrigger, setEmailAllTrigger] = useState(0);

    useEffect(() => {
        if (translations.ContactUs) document.title = translations.ContactUs;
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

            const queryString = queryParams.toString();
            const response = await fetch(`${adminPanelBackendPath}/System/GetContactUs?${queryString}`, {
                method: "GET",
                headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "x-user": "admin" },
            });
            const data = await response.json();
            const contacts = Array.isArray(data?.data) ? data.data : (Array.isArray(data) ? data : []);
            const title = translations.ContactUs;
            const headers = [
                translations.FullName,
                translations.Email,
                translations.Message,
                translations.createdAt,
            ];
            const rows = contacts.map((contact) => [
                contact.fullname || "-",
                contact.email || "-",
                contact.message || "-",
                contact.createdAt || "-",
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
        <div className="ContactUs-container">
            <div className="contactus-container">
                <h6 className="contactus-headingname">{translations.ContactUs}</h6>
                <div className="contactus-form-container">
                    {alertMessage && <AlertMessage message={alertMessage} onClose={() => setAlertMessage("")} />}
                    {warningMessage && <WarningModal message={warningMessage} onClose={() => setWarningMessage("")} />}
                    <div className="contactus-header">
                        <SearchInput
                            placeholder={translations.searchPlaceholder}
                            value={searchValue}
                            onChange={(e) => setSearchValue(e.target.value)}
                        />
                        <button
                            type="button"
                            className="btn-email-all"
                            onClick={() => setEmailAllTrigger((prev) => prev + 1)}
                            title={translations.broadcastemailcontacts}
                        >
                            <MailOutlineIcon fontSize="small" />
                            <span>{translations.EmailAll}</span>
                        </button>
                        <ExportButton onExport={handleExport} disabled={exportLoading} />
                    </div>
                    <GetContactUs
                        searchValue={searchValue}
                        emailAllTrigger={emailAllTrigger}
                    />
                </div>
            </div>
        </div>
    </>);
};

export default ContactUs;