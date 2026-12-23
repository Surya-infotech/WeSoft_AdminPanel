import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from "react-router-dom";
import AlertMessage from '../Custom/AlertMessage';
import WarningModal from '../Custom/WarningModal';
import SearchInput from '../Custom/SearchInput';
import { useLanguage } from '../../Context/LanguageContext';
import GetCoupon from '../../Components/Subscription/Coupon/GetCoupon';
import "../../Scss/Subscription/Coupon/coupon.scss";

const Coupon = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { translations } = useLanguage();
    const [alertMessage, setAlertMessage] = useState("");
    const [warningMessage, setWarningMessage] = useState("");
    const [searchValue, setSearchValue] = useState("");

    useEffect(() => {
        if (translations.Coupon) document.title = translations.Coupon;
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

    const handleAddNewClick = () => navigate('/Subscription/AddCoupon');

    return (
        <div className="Coupon-container">
            <div className="coupon-container">
                <h6 className="coupon-headingname">{translations.Coupon}</h6>
                <div className="coupon-form-container">
                    {alertMessage && <AlertMessage message={alertMessage} onClose={() => setAlertMessage("")} />}
                    {warningMessage && <WarningModal message={warningMessage} onClose={() => setWarningMessage("")} />}
                    <div className="coupon-header">
                        <SearchInput
                            placeholder={translations.searchPlaceholder}
                            value={searchValue}
                            onChange={(e) => setSearchValue(e.target.value)}
                        />
                        <button type="button" className="add-new-btn" onClick={handleAddNewClick}>
                            {translations.addNew}
                        </button>
                    </div>
                    <GetCoupon searchValue={searchValue} />
                </div>
            </div>
        </div>
    );
};

export default Coupon;
