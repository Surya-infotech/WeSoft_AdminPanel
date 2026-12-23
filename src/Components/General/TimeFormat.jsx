import Dropdown from "../Dropdown/Dropdown";
import { useLanguage } from "../../Context/LanguageContext";

const TIME_FORMAT_OPTIONS = [
    { label: "hh:mm:ss A", value: "hh:mm:ss A" },
    { label: "HH:mm:ss", value: "HH:mm:ss" },
    { label: "hh:mm A", value: "hh:mm A" },
    { label: "HH:mm", value: "HH:mm" },
];

const TimeFormat = ({ selectedTimeFormat, onFormatChange, disabled = false, showSearch = false }) => {
    const { translations } = useLanguage();

    return (
        <Dropdown
            selectedValue={selectedTimeFormat}
            onValueChange={onFormatChange}
            label={translations.timeformat}
            options={TIME_FORMAT_OPTIONS}
            labelKey="label"
            valueKey="value"
            placeholder={translations.selecttimeformat}
            disabled={disabled}
            showSearch={showSearch}
        />
    );
};

export default TimeFormat;