import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from "react-router-dom";
import AlertMessage from '../Custom/AlertMessage';
import WarningModal from '../Custom/WarningModal';
import SearchInput from '../Custom/SearchInput';
import { useLanguage } from '../../Context/LanguageContext';
import GetAddon from '../../Components/Subscription/Addon/GetAddon';
import "../../Scss/Subscription/Addon/addon.scss";

const Addon = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { translations } = useLanguage();
    const [alertMessage, setAlertMessage] = useState("");
    const [warningMessage, setWarningMessage] = useState("");
    const [searchValue, setSearchValue] = useState("");

    useEffect(() => {
        if (translations.Addon) document.title = translations.Addon;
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

    const handleAddNewClick = () => navigate(`/Subscription/AddAddon`);

    return (<>
        <div className="Addon-container">
            <div className="addon-container">
                <h6 className="addon-headingname">{translations.Addon}</h6>
                <div className="addon-form-container">
                    {alertMessage && <AlertMessage message={alertMessage} onClose={() => setAlertMessage("")} />}
                    {warningMessage && <WarningModal message={warningMessage} onClose={() => setWarningMessage("")} />}
                    <div className="addon-header">
                        <SearchInput
                            placeholder={translations.searchPlaceholder}
                            value={searchValue}
                            onChange={(e) => setSearchValue(e.target.value)}
                        />
                        <button type="button" className="add-new-btn" onClick={handleAddNewClick}>{translations.addNew}</button>
                    </div>
                    <GetAddon searchValue={searchValue} />
                </div>
            </div>
        </div>
    </>);
};

export default Addon;