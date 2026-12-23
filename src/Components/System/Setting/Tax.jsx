import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useLanguage } from "../../../Context/LanguageContext";
import SearchInput from "../../../Pages/Custom/SearchInput";
import "../../../Scss/System/Setting/tax.scss";
import GetTax from "./GetTax";

const Tax = () => {
    const navigate = useNavigate();
    const { translations } = useLanguage();
    const [searchValue, setSearchValue] = useState("");

    useEffect(() => {
        if (translations.Taxes) document.title = translations.Taxes;
    }, [translations]);

    const handleAddNewClick = () => navigate(`/System/Setting/AddTax`);

    return (
        <div className="tax-tab-container">
            <div className="tax-header">
                <SearchInput
                    placeholder={translations.searchPlaceholder}
                    value={searchValue}
                    onChange={(e) => setSearchValue(e.target.value)}
                />
                <button type="button" className="add-new-btn" onClick={handleAddNewClick}>
                    {translations.addNew}
                </button>
            </div>
            <GetTax searchValue={searchValue} />
        </div>
    );
};

export default Tax;
