import { useEffect, useState } from 'react';
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from '../../../Middleware/Auth';
import WarningModal from '../../../Pages/Custom/WarningModal';
import FormSkeleton from '../../../Pages/Custom/FormSkeleton';
import CustomSwitch from '../../../Pages/Custom/CustomSwitch';
import "../../../Scss/Subscription/Addon/addaddon.scss";
import Dropdown from '../../Dropdown/Dropdown';
import CheckToken from '../../../utils/CheckToken';
import HandleUnauthorized from '../../../utils/HandleUnauthorized';
import { useLanguage } from '../../../Context/LanguageContext';
import { getDefaultModulesState, getModuleDefs, normalizeModulesFromRecord } from '../../../utils/PlanUtils';

const EditAddon = () => {
    const navigate = useNavigate();
    const { logoutUser } = useAuth();
    const { translations } = useLanguage();
    const { id } = useParams();
    const adminPanelBackendPath = import.meta.env.VITE_BACKEND_URL;
    const tokenname = import.meta.env.VITE_AdminTOKEN_NAME;
    const [warningMessage, setWarningMessage] = useState("");
    const [showWarning, setShowWarning] = useState(false);
    const [loading, setLoading] = useState(true);
    const token = localStorage.getItem(tokenname);

    const [addonName, setAddonName] = useState("");
    const [addonType, setAddonType] = useState("limit");
    const [pageName, setPageName] = useState("");
    const [pageLimit, setPageLimit] = useState("");
    const [durationType, setDurationType] = useState("");
    const [duration, setDuration] = useState("");
    const [price, setPrice] = useState("");

    const [modules, setModules] = useState(() => getDefaultModulesState());

    const moduleList = getModuleDefs(translations);

    const handleModuleChange = (key, value) => {
        setModules(prev => ({ ...prev, [key]: value }));
    };

    useEffect(() => {
        if (translations.editaddon) document.title = translations.editaddon;
    }, [translations]);

    useEffect(() => {
        if (!CheckToken(token, logoutUser, navigate)) return;
        fetchAddonDetails();
    }, [token, logoutUser, navigate, adminPanelBackendPath, id]);

    const fetchAddonDetails = async () => {
        try {
            setLoading(true);
            const response = await fetch(`${adminPanelBackendPath}/Subscription/EditAddon/${id}`, {
                method: "GET",
                headers: { "Authorization": `Bearer ${token}`, "Content-Type": "application/json", "x-user": "admin" },
            });

            const data = await response.json();
            if (HandleUnauthorized(data, logoutUser, navigate)) return;

            if (response.ok) {
                setAddonName(data.addonname || "");
                setAddonType(data.addontype || "limit");
                setPageName(data.pagename || "");
                setPageLimit(data.pagelimit ?? "");
                setDurationType(data.duration || "");
                setDuration(data.durationvalue ?? "");
                setPrice(data.price ?? "");
                if (data.modules) {
                    setModules(normalizeModulesFromRecord(data.modules));
                }
            } else {
                const errorMessages = {
                    "Addon not found": translations.addonnotfound,
                    "Server error": translations.servererror
                };
                setWarningMessage(errorMessages[data.message] || translations.servererror);
                setShowWarning(true);
            }
        } catch {
            setWarningMessage(translations.servererror);
            setShowWarning(true);
        } finally {
            setLoading(false);
        }
    };

    const addonTypeOptions = [
        { id: "limit", name: translations.limit },
        { id: "module", name: translations.module }
    ];

    const pageNameOptions = [
        { id: "business", name: translations.Business },
        { id: "branch", name: translations.branch },
        { id: "aiassistant", name: translations.aiassistant }
    ];

    const durationTypeOptions = [
        { id: "month", name: translations.months },
        { id: "year", name: translations.years }
    ];

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!CheckToken(token, logoutUser, navigate)) return;

        if (!durationType) {
            setWarningMessage(translations.servererror);
            setShowWarning(true);
            return;
        }

        if (addonType === "limit" && (!pageName || !pageLimit)) {
            setWarningMessage(translations.servererror);
            setShowWarning(true);
            return;
        }

        if (addonType === "module" && !Object.values(modules).some(Boolean)) {
            setWarningMessage(translations.selectatleastonemodule);
            setShowWarning(true);
            return;
        }

        try {
            const addonData = {
                addonname: addonName,
                addontype: addonType,
                pagename: addonType === "limit" ? pageName : undefined,
                pagelimit: addonType === "limit" ? Number(pageLimit) : undefined,
                modules: addonType === "module" ? modules : undefined,
                duration: durationType,
                durationvalue: Number(duration),
                price: Number(price)
            };

            const response = await fetch(`${adminPanelBackendPath}/Subscription/UpdateAddon/${id}`, {
                method: "PUT",
                headers: { "Authorization": `Bearer ${token}`, "Content-Type": "application/json", "x-user": "admin" },
                body: JSON.stringify(addonData),
            });

            const data = await response.json();
            if (HandleUnauthorized(data, logoutUser, navigate)) return;

            if (response.ok) {
                navigate(`/Subscription/Addon`, { state: { message: translations.updateaddonsuccessfull } });
            } else {
                const errorMessages = {
                    "Addon name with same duration already exists": translations.addonnamewithsamedurationalreadyexists,
                    "Addon not found": translations.addonnotfound,
                    "Server error": translations.servererror
                };
                setWarningMessage(errorMessages[data.message] || translations.servererror);
                setShowWarning(true);
            }
        } catch {
            setWarningMessage(translations.servererror);
            setShowWarning(true);
        }
    };

    const handleCancel = () => navigate(`/Subscription/Addon`);
    const handleWarningClose = () => setShowWarning(false);

    return (<>
        {showWarning && <WarningModal message={warningMessage} onClose={handleWarningClose} />}
        <div className="AddAddon-container">
            <div className="Addaddon-container">
                <h6 className="Addaddon-headingname">{translations.editaddon}</h6>
                <div className="Addaddon-form-container">
                    {loading ? (
                        <FormSkeleton fields={6} />
                    ) : (
                        <form onSubmit={handleSubmit} autoComplete="off">
                            <div className="form-row">
                                <div className="form-group">
                                    <label htmlFor="addonName">{translations.addonname}</label>
                                    <input
                                        type="text"
                                        id="addonName"
                                        placeholder={translations.enteraddonname}
                                        value={addonName}
                                        onChange={(e) => setAddonName(e.target.value)}
                                        required
                                        autoComplete="off"
                                    />
                                </div>
                                <div className="form-group">
                                    <label>{translations.addontype}</label>
                                    <div className="radio-group">
                                        {addonTypeOptions.map((type) => (
                                            <label key={type.id} className="radio-label">
                                                <input
                                                    type="radio"
                                                    name="addonType"
                                                    value={type.id}
                                                    checked={addonType === type.id}
                                                    onChange={(e) => {
                                                        const nextType = e.target.value;
                                                        setAddonType(nextType);
                                                        if (nextType === "limit") {
                                                            setModules(getDefaultModulesState());
                                                        } else {
                                                            setPageName("");
                                                            setPageLimit("");
                                                        }
                                                    }}
                                                    required
                                                />
                                                <span>{type.name}</span>
                                            </label>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {addonType === "limit" && (
                                <div className="form-row">
                                    <div className="form-group">
                                        <Dropdown
                                            label={translations.pagename}
                                            options={pageNameOptions}
                                            labelKey="name"
                                            valueKey="id"
                                            selectedValue={pageName}
                                            onValueChange={(val) => setPageName(val)}
                                            placeholder={translations.pagename}
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label htmlFor="pageLimit">{translations.pagelimit}</label>
                                        <input
                                            type="number"
                                            id="pageLimit"
                                            min="1"
                                            placeholder={translations.enterpagelimit}
                                            value={pageLimit}
                                            onChange={(e) => setPageLimit(e.target.value)}
                                            required
                                            autoComplete="off"
                                        />
                                    </div>
                                </div>
                            )}

                            {addonType === "module" && (
                                <div className="modules-access-section">
                                    <h6 className="modules-access-heading">{translations.moduleaccess}</h6>
                                    <div className="modules-grid">
                                        {moduleList.map((mod) => (
                                            <div key={mod.key} className="module-item">
                                                <label htmlFor={`module-${mod.key}`}>{mod.label}</label>
                                                <CustomSwitch
                                                    id={`module-${mod.key}`}
                                                    checked={modules[mod.key] || false}
                                                    onChange={(e) => handleModuleChange(mod.key, e.target.checked)}
                                                />
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <div className="form-row">
                                <div className="form-group">
                                    <Dropdown
                                        label={translations.durationtype}
                                        options={durationTypeOptions}
                                        labelKey="name"
                                        valueKey="id"
                                        selectedValue={durationType}
                                        onValueChange={(val) => setDurationType(val)}
                                        placeholder={translations.selectdurationtype}
                                    />
                                </div>
                                <div className="form-group">
                                    <label htmlFor="duration">{translations.duration}</label>
                                    <input
                                        type="number"
                                        id="duration"
                                        min="1"
                                        placeholder={translations.enterduration}
                                        value={duration}
                                        onChange={(e) => setDuration(e.target.value)}
                                        required
                                        autoComplete="off"
                                    />
                                </div>
                            </div>

                            <div className="form-row">
                                <div className="form-group">
                                    <label htmlFor="price">{translations.price}</label>
                                    <input
                                        type="number"
                                        id="price"
                                        min="0"
                                        step="any"
                                        placeholder={translations.priceplaceholder}
                                        value={price}
                                        onChange={(e) => setPrice(e.target.value)}
                                        required
                                        autoComplete="off"
                                    />
                                </div>
                            </div>

                            <div className="button-group">
                                <button type="button" className="btn btn-secondary cancelbtn" onClick={handleCancel}>{translations.cancel}</button>
                                <button type="submit" className="btn btn-success submit-btn">{translations.save}</button>
                            </div>
                        </form>
                    )}
                </div>
            </div>
        </div>
    </>);
};

export default EditAddon;