import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import AlertMessage from "../Custom/AlertMessage";
import WarningModal from "../Custom/WarningModal";
import ExportButton from "../Custom/ExportButton";
import { useLanguage } from "../../Context/LanguageContext";
import { useAuth } from "../../Middleware/Auth";
import CheckToken from "../../utils/CheckToken";
import HandleUnauthorized from "../../utils/HandleUnauthorized";
import { exportTableData } from "../../utils/exportTableData";
import {
    buildMonthlyTaxExportHeaders,
    buildMonthlyTaxExportRows,
    buildTaxColumns,
} from "../../utils/taxReportHelpers";
import "../../Scss/Subscription/TaxReport/taxreport.scss";
import GetTaxReport from "../../Components/Subscription/TaxReport/GetTaxReport";
import { useFiscalYear } from "../../Context/FiscalYearContext";

const TaxReport = () => {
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
    const [showWarning, setShowWarning] = useState(false);
    const [exportLoading, setExportLoading] = useState(false);

    useEffect(() => {
        if (translations.TaxReport) document.title = translations.TaxReport;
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
            setShowWarning(true);
            navigate(location.pathname, { replace: true });
        }
    }, [location, navigate]);

    const handleExport = async (format) => {
        if (!CheckToken(token, logoutUser, navigate)) return;
        if (!selectedFiscalYear) {
            setWarningMessage(translations.selectfiscalyear);
            setShowWarning(true);
            return;
        }

        setExportLoading(true);
        try {
            const response = await fetch(`${adminPanelBackendPath}/Report/GetTaxReport/${selectedFiscalYear}`, {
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
                setShowWarning(true);
                setExportLoading(false);
                return;
            }

            const taxWiseRows = Array.isArray(data.taxWiseSummary) ? data.taxWiseSummary : [];
            const monthlyRows = Array.isArray(data.monthlyTaxSummary) ? data.monthlyTaxSummary : [];
            const currency = data.currencyDetails || data.currency || null;
            const taxColumns = buildTaxColumns(taxWiseRows, monthlyRows);
            const sortedMonthlyRows = [...monthlyRows].sort((a, b) => (a.month ?? 0) - (b.month ?? 0));
            const fiscalYearLabel = fiscalYears.find((year) => year.fiscalyearid === selectedFiscalYear)?.fiscalyear || "";
            const title = `${translations.monthlytaxsummary}${fiscalYearLabel ? ` (${fiscalYearLabel})` : ""}`;
            const headers = buildMonthlyTaxExportHeaders(taxColumns, translations);
            const rows = buildMonthlyTaxExportRows(sortedMonthlyRows, taxColumns, currency, translations);

            exportTableData({
                format,
                title,
                headers,
                rows,
            });
        } catch {
            setWarningMessage(translations.servererror);
            setShowWarning(true);
        } finally {
            setExportLoading(false);
        }
    };

    return (
        <>
            <div className="TaxReport-container">
                <div className="taxreport-container">
                    <h6 className="taxreport-headingname">{translations.TaxReport}</h6>
                    <div className="taxreport-form-container">
                        {alertMessage && <AlertMessage message={alertMessage} onClose={() => setAlertMessage("")} />}
                        {showWarning && <WarningModal message={warningMessage} onClose={() => setShowWarning(false)} />}
                        <div className="taxreport-header">
                            <ExportButton onExport={handleExport} disabled={exportLoading} />
                        </div>
                        <GetTaxReport selectedFiscalYear={selectedFiscalYear} />
                    </div>
                </div>
            </div>
        </>
    );
};

export default TaxReport;
