import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from "react-router-dom";
import AlertMessage from '../Custom/AlertMessage';
import WarningModal from '../Custom/WarningModal';
import SearchInput from '../Custom/SearchInput';
import { useLanguage } from '../../Context/LanguageContext';
import GetPlan from '../../Components/Subscription/Plan/GetPlan';
import "../../Scss/Subscription/Plan/plan.scss";

const Plan = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { translations } = useLanguage();
    const [alertMessage, setAlertMessage] = useState("");
    const [warningMessage, setWarningMessage] = useState("");
    const [searchValue, setSearchValue] = useState("");

    useEffect(() => {
        if (translations.Plan) document.title = translations.Plan;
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

    const handleAddNewClick = () => navigate(`/Subscription/AddPlan`);

    return (<>
        <div className="Plan-container">
            <div className="plan-container">
                <h6 className="plan-headingname">{translations.Plan}</h6>
                <div className="plan-form-container">
                    {alertMessage && <AlertMessage message={alertMessage} onClose={() => setAlertMessage("")} />}
                    {warningMessage && <WarningModal message={warningMessage} onClose={() => setWarningMessage("")} />}
                    <div className="plan-header">
                        <SearchInput
                            placeholder={translations.searchPlaceholder}
                            value={searchValue}
                            onChange={(e) => setSearchValue(e.target.value)}
                        />
                        <button type="button" className="add-new-btn" onClick={handleAddNewClick}>{translations.addNew}</button>
                    </div>
                    <GetPlan searchValue={searchValue} />
                </div>
            </div>
        </div>
    </>);
};

export default Plan;