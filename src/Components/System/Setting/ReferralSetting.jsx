import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import '../../../Scss/System/Setting/referralsetting.scss';
import { useLanguage } from '../../../Context/LanguageContext';
import { useAuth } from '../../../Middleware/Auth';
import FormSkeleton from '../../../Pages/Custom/FormSkeleton';
import WarningModal from '../../../Pages/Custom/WarningModal';
import AlertMessage from '../../../Pages/Custom/AlertMessage';
import CheckToken from '../../../utils/CheckToken';
import HandleUnauthorized from '../../../utils/HandleUnauthorized';

const ReferralSetting = () => {
    const navigate = useNavigate();
    const { logoutUser } = useAuth();
    const { translations } = useLanguage();
    const adminPanelBackendPath = import.meta.env.VITE_BACKEND_URL;
    const tokenname = import.meta.env.VITE_AdminTOKEN_NAME;
    const token = localStorage.getItem(tokenname);
    const [loading, setLoading] = useState(true);
    const [warningMessage, setWarningMessage] = useState('');
    const [showWarning, setShowWarning] = useState(false);
    const [successMessage, setSuccessMessage] = useState('');
    const [referralPoint, setReferralPoint] = useState('');
    const [conversionRate, setConversionRate] = useState('');

    useEffect(() => {
        if (translations.referralsetting) document.title = translations.referralsetting;
    }, [translations]);

    useEffect(() => {
        if (!CheckToken(token, logoutUser, navigate)) return;

        const fetchReferralSettings = async () => {
            try {
                setLoading(true);
                const response = await fetch(`${adminPanelBackendPath}/System/GetReferralSetting`, {
                    method: 'GET',
                    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'x-user': 'admin' },
                });
                const data = await response.json();
                if (HandleUnauthorized(data, logoutUser, navigate)) return;

                if (response.ok && data) {
                    setReferralPoint(data.referralpoint ?? '');
                    setConversionRate(data.conversionrate ?? '');
                }
            } catch {
                setWarningMessage(translations.servererror);
                setShowWarning(true);
            } finally {
                setLoading(false);
            }
        };

        fetchReferralSettings();
    }, [token, navigate, logoutUser, adminPanelBackendPath, translations]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!CheckToken(token, logoutUser, navigate)) return;

        if (referralPoint === '' || conversionRate === '') {
            setWarningMessage(translations.allfieldrequired);
            setShowWarning(true);
            return;
        }

        try {
            const response = await fetch(`${adminPanelBackendPath}/System/UpdateReferralSetting`, {
                method: 'PUT',
                headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'x-user': 'admin' },
                body: JSON.stringify({
                    referralpoint: Number(referralPoint),
                    conversionrate: Number(conversionRate),
                }),
            });

            const data = await response.json();
            if (HandleUnauthorized(data, logoutUser, navigate)) return;

            if (response.ok) {
                setSuccessMessage(translations.updatereferralsettingssuccessfull);
            } else {
                const errorMessages = {
                    'Server error': translations.servererror,
                    'All fields are required': translations.allfieldrequired,
                };
                setWarningMessage(errorMessages[data.message] || translations.servererror);
                setShowWarning(true);
            }
        } catch {
            setWarningMessage(translations.servererror);
            setShowWarning(true);
        }
    };

    const handleWarningClose = () => setShowWarning(false);
    const handleCloseAlert = () => setSuccessMessage('');

    return (
        <>
            {showWarning && <WarningModal message={warningMessage} onClose={handleWarningClose} />}
            {successMessage && <AlertMessage message={successMessage} onClose={handleCloseAlert} />}
            <div className="ReferralSetting-container">
                {loading ? (
                    <FormSkeleton fields={4} />
                ) : (
                    <form onSubmit={handleSubmit}>
                        <div className="form-row">
                            <div className="form-group">
                                <label htmlFor="referral-point">{translations.referralpoint}</label>
                                <input
                                    id="referral-point"
                                    type="number"
                                    className="form-control"
                                    placeholder={translations.enterreferralpoint}
                                    value={referralPoint}
                                    min={0}
                                    step="any"
                                    onChange={(e) => setReferralPoint(e.target.value)}
                                />
                            </div>
                            <div className="form-group">
                                <label htmlFor="conversion-rate">{translations.conversionrate}</label>
                                <input
                                    id="conversion-rate"
                                    type="number"
                                    className="form-control"
                                    placeholder={translations.enterconversionrate}
                                    value={conversionRate}
                                    min={0}
                                    step="any"
                                    onChange={(e) => setConversionRate(e.target.value)}
                                />
                            </div>
                        </div>
                        <div className="button-group">
                            <button type="submit" className="btn btn-success submit-btn">
                                {translations.save}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </>
    );
};

export default ReferralSetting;
