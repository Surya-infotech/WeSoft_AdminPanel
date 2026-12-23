import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useLanguage } from '../../Context/LanguageContext';
import GetHelpCenter from '../../Components/System/HelpCenter/GetHelpCenter';
import AlertMessage from '../Custom/AlertMessage';
import WarningModal from '../Custom/WarningModal';
import SearchInput from '../Custom/SearchInput';
import '../../Scss/System/HelpCenter/helpcenter.scss';

const HelpCenter = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { translations } = useLanguage();
    const [alertMessage, setAlertMessage] = useState('');
    const [warningMessage, setWarningMessage] = useState('');
    const [searchValue, setSearchValue] = useState('');

    useEffect(() => {
        if (translations.helpcenter) document.title = translations.helpcenter;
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

    return (
        <div className="HelpCenter-container">
            <div className="helpcenter-container">
                <h6 className="helpcenter-headingname">{translations.helpcenter}</h6>
                <div className="helpcenter-form-container">
                    {alertMessage && <AlertMessage message={alertMessage} onClose={() => setAlertMessage('')} />}
                    {warningMessage && <WarningModal message={warningMessage} onClose={() => setWarningMessage('')} />}
                    <div className="helpcenter-header">
                        <SearchInput
                            placeholder={translations.searchPlaceholder}
                            value={searchValue}
                            onChange={(e) => setSearchValue(e.target.value)}
                        />
                    </div>
                    <GetHelpCenter searchValue={searchValue} />
                </div>
            </div>
        </div>
    );
};

export default HelpCenter;
