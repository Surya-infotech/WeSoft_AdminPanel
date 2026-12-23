import Dropdown from "../Dropdown/Dropdown";
import { useLanguage } from "../../Context/LanguageContext";

const DATE_FORMAT_OPTIONS = [
    { label: "MM/DD/YYYY", value: "MM/DD/YYYY" },
    { label: "DD/MM/YYYY", value: "DD/MM/YYYY" },
    { label: "YYYY/MM/DD", value: "YYYY/MM/DD" },
    { label: "MMMM DD, YYYY", value: "MMMM DD, YYYY" },
];

const DateFormat = ({ selectedDateFormat, onFormatChange, disabled = false, showSearch = false }) => {
    const { translations } = useLanguage();

    return (
        <Dropdown
            selectedValue={selectedDateFormat}
            onValueChange={onFormatChange}
            label={translations.dateformat}
            options={DATE_FORMAT_OPTIONS}
            labelKey="label"
            valueKey="value"
            placeholder={translations.selectdateformat}
            disabled={disabled}
            showSearch={showSearch}
        />
    );
};

export default DateFormat;