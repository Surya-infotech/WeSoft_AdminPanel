import moment from "moment-timezone";
import { useMemo } from "react";
import Dropdown from "../Dropdown/Dropdown";
import { useLanguage } from "../../Context/LanguageContext";

const getUTCOffset = (tzName) => {
    try {
        const offsetMinutes = moment.tz(tzName).utcOffset();
        const offsetHours = Math.floor(offsetMinutes / 60);
        const offsetRemainingMinutes = Math.abs(offsetMinutes % 60);
        const offsetSign = offsetHours >= 0 ? "+" : "-";
        return `${offsetSign}${String(Math.abs(offsetHours)).padStart(2, "0")}:${String(offsetRemainingMinutes).padStart(2, "0")}`;
    } catch {
        return "+00:00";
    }
};

const TimeZone = ({ selectedTimeZone, onTimeZoneChange, disabled = false, showSearch = true }) => {
    const { translations } = useLanguage();

    const timeZoneOptions = useMemo(() => {
        return moment.tz.names().map((tz) => ({
            value: tz,
            label: `${tz} (UTC ${getUTCOffset(tz)})`,
        }));
    }, []);

    return (
        <Dropdown
            selectedValue={selectedTimeZone}
            onValueChange={onTimeZoneChange}
            label={translations.timezone}
            options={timeZoneOptions}
            labelKey="label"
            valueKey="value"
            placeholder={translations.selecttimezone}
            disabled={disabled}
            showSearch={showSearch}
        />
    );
};

export default TimeZone;