import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useLanguage } from "../../../Context/LanguageContext";
import SearchInput from "../../../Pages/Custom/SearchInput";
import "../../../Scss/System/Setting/currency.scss";
import GetCurrency from "./GetCurrency";

const Currency = () => {
    const navigate = useNavigate();
    const { translations } = useLanguage();
    const [searchValue, setSearchValue] = useState("");

    useEffect(() => {
        if (translations.currency) document.title = translations.currency;
    }, [translations]);

    const handleAddNewClick = () => navigate(`/System/Setting/AddCurrency`);

    return (
        <div className="currency-tab-container">
            <div className="currency-header">
                <SearchInput
                    placeholder={translations.searchPlaceholder}
                    value={searchValue}
                    onChange={(e) => setSearchValue(e.target.value)}
                />
                <button type="button" className="add-new-btn" onClick={handleAddNewClick}>
                    {translations.addNew}
                </button>
            </div>
            <GetCurrency searchValue={searchValue} />
        </div>
    );
};

export default Currency;
