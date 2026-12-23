import { useEffect, useMemo, useRef, useState } from 'react';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { useNavigate } from "react-router-dom";
import { useAuth } from '../../../Middleware/Auth';
import WarningModal from '../../../Pages/Custom/WarningModal';
import FormSkeleton from '../../../Pages/Custom/FormSkeleton';
import CustomSwitch from '../../../Pages/Custom/CustomSwitch';
import DeleteIcon from '@mui/icons-material/Delete';
import AddIcon from '@mui/icons-material/Add';
import Dropdown from '../../Dropdown/Dropdown';
import MultiDropdown from '../../Dropdown/MultiDropdown';
import CheckToken from '../../../utils/CheckToken';
import HandleUnauthorized from '../../../utils/HandleUnauthorized';
import { useLanguage } from '../../../Context/LanguageContext';
import { formatPlanPrice } from '../../../utils/CurrencyFormatter';
import { getDurationText } from '../../../utils/DurationFormatter';
import { getDefaultModulesState, getModuleDefs } from '../../../utils/PlanUtils';
import "../../../Scss/Subscription/SubscriptionHistory/addsubscription.scss";

const AddSubscription = () => {
    const navigate = useNavigate();
    const { logoutUser } = useAuth();
    const { translations } = useLanguage();
    const translationsRef = useRef(translations);
    translationsRef.current = translations;
    const adminPanelBackendPath = import.meta.env.VITE_BACKEND_URL;
    const tokenname = import.meta.env.VITE_AdminTOKEN_NAME;
    const token = localStorage.getItem(tokenname);

    const [warningMessage, setWarningMessage] = useState("");
    const [showWarning, setShowWarning] = useState(false);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    const [owners, setOwners] = useState([]);
    const [plans, setPlans] = useState([]);
    const [addons, setAddons] = useState([]);
    const [currency, setCurrency] = useState(null);

    // Assignment mode: "existing" or "free"
    const [assignMode, setAssignMode] = useState("existing");

    const [selectedOwner, setSelectedOwner] = useState("");
    const [selectedPlan, setSelectedPlan] = useState("");
    const [startDate, setStartDate] = useState(new Date());
    const [selectedAddons, setSelectedAddons] = useState([]);

    // Free plan custom states
    const [freeDurationType, setFreeDurationType] = useState("day");
    const [freeDurationValue, setFreeDurationValue] = useState("14");
    const [freePlanAccess, setFreePlanAccess] = useState("limited");
    const [freePlanLimits, setFreePlanLimits] = useState([
        { page: "Business", limit: "1" },
        { page: "Branch", limit: "1" }
    ]);
    const [freeModules, setFreeModules] = useState(() => getDefaultModulesState());

    const moduleList = getModuleDefs(translations);

    const pageOptions = [
        { id: "Business", name: translations.Business },
        { id: "Branch", name: translations.Branches },
        { id: "aiassistant", name: translations.aiassistant }
    ];

    const durationTypes = [
        { id: "day", name: translations.day },
        { id: "week", name: translations.week },
        { id: "month", name: translations.month },
        { id: "year", name: translations.year }
    ];

    const planAccessOptions = [
        { id: "limited", name: translations.Limited },
        { id: "unlimited", name: translations.Unlimited }
    ];

    const handlePlanLimitChange = (index, field, value) => {
        if (field === 'page' && value) {
            const isDuplicate = freePlanLimits.some((limit, i) => i !== index && limit.page === value);
            if (isDuplicate) {
                const pageName = pageOptions.find(opt => opt.id === value)?.name || value;
                setWarningMessage(`${pageName} ${translations.alreadyselected}`);
                setShowWarning(true);
                return;
            }
        }
        const updatedPlanLimits = [...freePlanLimits];
        updatedPlanLimits[index][field] = value;
        setFreePlanLimits(updatedPlanLimits);
    };

    const addPlanLimit = () => {
        setFreePlanLimits([...freePlanLimits, { page: "", limit: "" }]);
    };

    const removePlanLimit = (index) => {
        if (freePlanLimits.length > 1) {
            setFreePlanLimits(freePlanLimits.filter((_, i) => i !== index));
        }
    };

    const handleModuleChange = (key, value) => {
        setFreeModules(prev => ({ ...prev, [key]: value }));
    };

    useEffect(() => {
        const title = translations.addsubscription;
        if (title) document.title = title;
    }, [translations]);

    useEffect(() => {
        if (!CheckToken(token, logoutUser, navigate)) return;

        const fetchData = async () => {
            try {
                setLoading(true);

                const [ownersRes, plansRes, addonsRes] = await Promise.all([
                    fetch(`${adminPanelBackendPath}/Users/GetOwners`, {
                        method: "GET",
                        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "x-user": "admin" },
                    }),
                    fetch(`${adminPanelBackendPath}/Subscription/GetPlans`, {
                        method: "GET",
                        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "x-user": "admin" },
                    }),
                    fetch(`${adminPanelBackendPath}/Subscription/GetAddons`, {
                        method: "GET",
                        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "x-user": "admin" },
                    })
                ]);

                const [ownersData, plansData, addonsData] = await Promise.all([
                    ownersRes.json(),
                    plansRes.json(),
                    addonsRes.json()
                ]);

                if (
                    HandleUnauthorized(ownersData, logoutUser, navigate) ||
                    HandleUnauthorized(plansData, logoutUser, navigate) ||
                    HandleUnauthorized(addonsData, logoutUser, navigate)
                ) {
                    return;
                }

                if (ownersRes.ok) {
                    setOwners(Array.isArray(ownersData) ? ownersData : ownersData.owners || []);
                }
                if (plansRes.ok) {
                    const rawPlans = plansData.plans || plansData || [];
                    const plansList = Array.isArray(rawPlans) ? rawPlans : [];
                    setPlans(plansList);
                    if (plansData.currency) setCurrency(plansData.currency);

                    // Prefill default free plan values from catalog free plan if available
                    const dbFreePlan = plansList.find(p => p.plantype?.toLowerCase() === 'free');
                    if (dbFreePlan) {
                        if (dbFreePlan.duration) setFreeDurationType(dbFreePlan.duration.toLowerCase());
                        if (dbFreePlan.durationvalue) setFreeDurationValue(String(dbFreePlan.durationvalue));
                        if (dbFreePlan.planaccess) setFreePlanAccess(dbFreePlan.planaccess.toLowerCase());
                        if (Array.isArray(dbFreePlan.planlimits) && dbFreePlan.planlimits.length > 0) {
                            setFreePlanLimits(dbFreePlan.planlimits.map(l => ({ page: l.page, limit: String(l.limit) })));
                        }
                        if (dbFreePlan.modules) {
                            setFreeModules(prev => ({ ...prev, ...dbFreePlan.modules }));
                        }
                    }
                }
                if (addonsRes.ok) {
                    const rawAddons = addonsData.addons || addonsData || [];
                    setAddons(Array.isArray(rawAddons) ? rawAddons : []);
                    setCurrency((prev) => prev || addonsData.currency || null);
                }
            } catch {
                setWarningMessage(translationsRef.current.servererror);
                setShowWarning(true);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [token, logoutUser, navigate, adminPanelBackendPath]);

    const ownerOptions = useMemo(() => {
        return owners.map((owner) => {
            const fullName = `${owner.ownerfirstname || ""} ${owner.ownerlastname || ""}`.trim();
            const label = fullName ? `${fullName} (${owner.email})` : owner.email || `${translations.Owner} #${owner.ownerid}`;
            return {
                label,
                value: owner._id,
            };
        });
    }, [owners, translations]);

    const planOptions = useMemo(() => {
        return plans
            .filter((p) => p.status !== false && p.status !== "inactive")
            .map((plan) => {
                const durationLabel = getDurationText(plan.durationvalue, plan.duration, translations);
                const isFree = plan.plantype?.toLowerCase() === 'free';
                const priceFormatted = isFree ? "0" : (plan.price != null ? formatPlanPrice(plan.price, currency) : "0");
                return {
                    label: `${plan.planname} (${plan.durationvalue} ${durationLabel}) - ${priceFormatted}`,
                    value: plan._id,
                };
            });
    }, [plans, currency, translations]);

    const addonOptions = useMemo(() => {
        const modLabelMap = Object.fromEntries(
            getModuleDefs(translations).map((m) => [m.key, m.label])
        );
        return addons
            .filter((a) => a.status !== false && a.status !== "inactive")
            .map((addon) => {
                const modNames = addon.modules && typeof addon.modules === "object"
                    ? Array.from(new Set(
                        Object.entries(addon.modules)
                            .filter(([, enabled]) => Boolean(enabled))
                            .map(([k]) => modLabelMap[k] || k)
                    )).join(", ")
                    : "";
                const pageLabel = addon.pagename
                    ? translations[addon.pagename] || translations[addon.pagename.toLowerCase()] || addon.pagename
                    : "";
                const typeText = addon.addontype === "limit"
                    ? `${addon.pagelimit || ""} ${pageLabel}`.trim()
                    : (modNames || translations.module);
                const priceFormatted = addon.price != null ? formatPlanPrice(addon.price, currency) : "0";
                return {
                    label: `${addon.addonname} (${typeText}) - ${priceFormatted}`,
                    value: addon._id,
                    ...addon,
                };
            });
    }, [addons, currency, translations]);

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!CheckToken(token, logoutUser, navigate)) return;

        if (!selectedOwner) {
            setWarningMessage(translations.selectowner);
            setShowWarning(true);
            return;
        }

        if (!startDate) {
            setWarningMessage(translations.selectstartdate);
            setShowWarning(true);
            return;
        }

        if (assignMode === "free") {
            if (!freeDurationType) {
                setWarningMessage(translations.selectdurationtype);
                setShowWarning(true);
                return;
            }
            if (!freeDurationValue || Number(freeDurationValue) <= 0) {
                setWarningMessage(translations.enterdurationvalue);
                setShowWarning(true);
                return;
            }
            if (freePlanAccess === "limited") {
                const validLimits = freePlanLimits.filter(l => l.page && l.limit);
                if (validLimits.length === 0) {
                    setWarningMessage(translations.enterlimits);
                    setShowWarning(true);
                    return;
                }
            }
        } else {
            if (!selectedPlan) {
                setWarningMessage(translations.selectplan);
                setShowWarning(true);
                return;
            }
        }

        try {
            setSubmitting(true);

            const formattedStartDate = `${startDate.getFullYear()}-${String(startDate.getMonth() + 1).padStart(2, '0')}-${String(startDate.getDate()).padStart(2, '0')}`;

            const payload = assignMode === "free" ? {
                isFreePlan: true,
                planname: "Free plan",
                plantype: "free",
                planaccess: freePlanAccess,
                duration: freeDurationType,
                durationvalue: Number(freeDurationValue),
                planlimits: freePlanAccess === "limited" ? freePlanLimits.filter(l => l.page && l.limit) : [],
                modules: freeModules,
                startdate: formattedStartDate,
                addons: [],
                paymentmethodname: "Cash",
            } : {
                planId: selectedPlan,
                startdate: formattedStartDate,
                addons: selectedAddons,
                paymentmethodname: "Cash",
            };

            const response = await fetch(`${adminPanelBackendPath}/Subscription/PurchasePlan/${selectedOwner}`, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                    "x-user": "admin",
                },
                body: JSON.stringify(payload),
            });

            const data = await response.json();
            if (HandleUnauthorized(data, logoutUser, navigate)) return;

            if (response.ok) {
                navigate("/Reports/SubscriptionHistory", {
                    state: { message: translations.addsubscriptionsuccessfull },
                });
            } else {
                setWarningMessage(data.message || translations.servererror);
                setShowWarning(true);
            }
        } catch {
            setWarningMessage(translations.servererror);
            setShowWarning(true);
        } finally {
            setSubmitting(false);
        }
    };

    const handleCancel = () => navigate("/Reports/SubscriptionHistory");

    return (<>
        {showWarning && <WarningModal message={warningMessage} onClose={() => setShowWarning(false)} />}
        <div className="AddSubscription-container">
            <div className="Addsubscription-container">
                <h6 className="Addsubscription-headingname">{translations.addsubscription}</h6>
                <div className="Addsubscription-form-container">
                    {loading ? (
                        <FormSkeleton fields={8} />
                    ) : (
                        <form onSubmit={handleSubmit}>
                            {/* Row 1: Owner and Plan Assignment Option */}
                            <div className="form-row">
                                <div className="form-group">
                                    <Dropdown
                                        label={translations.Owner}
                                        options={ownerOptions}
                                        labelKey="label"
                                        valueKey="value"
                                        selectedValue={selectedOwner}
                                        onValueChange={(val) => setSelectedOwner(val)}
                                        placeholder={translations.selectowner}
                                    />
                                </div>
                                <div className="form-group">
                                    <label>{translations.planassignment}</label>
                                    <div className="radio-group">
                                        <label className="radio-label">
                                            <input
                                                type="radio"
                                                name="assignMode"
                                                value="existing"
                                                checked={assignMode === "existing"}
                                                onChange={() => setAssignMode("existing")}
                                            />
                                            <span>{translations.existingplan}</span>
                                        </label>
                                        <label className="radio-label">
                                            <input
                                                type="radio"
                                                name="assignMode"
                                                value="free"
                                                checked={assignMode === "free"}
                                                onChange={() => {
                                                    setAssignMode("free");
                                                    setSelectedAddons([]);
                                                }}
                                            />
                                            <span>{translations.assignfreeplan}</span>
                                        </label>
                                    </div>
                                </div>
                            </div>

                            {assignMode === "existing" ? (
                                <>
                                    <div className="form-row">
                                        <div className="form-group">
                                            <Dropdown
                                                label={translations.Plan}
                                                options={planOptions}
                                                labelKey="label"
                                                valueKey="value"
                                                selectedValue={selectedPlan}
                                                onValueChange={(val) => setSelectedPlan(val)}
                                                placeholder={translations.selectplan}
                                            />
                                        </div>
                                        <div className="form-group">
                                            <label htmlFor="startDate">{translations.startdate}</label>
                                            <DatePicker
                                                id="startDate"
                                                selected={startDate}
                                                onChange={(date) => setStartDate(date)}
                                                dateFormat="yyyy-MM-dd"
                                                placeholderText={translations.startdateplaceholder}
                                                showYearDropdown
                                                scrollableYearDropdown
                                                autoComplete="off"
                                                dropdownMode="select"
                                                required
                                            />
                                        </div>
                                    </div>
                                    <div className="form-row">
                                        <div className="form-group">
                                            <MultiDropdown
                                                label={translations.addon}
                                                options={addonOptions}
                                                labelKey="label"
                                                valueKey="value"
                                                selectedValue={selectedAddons}
                                                onValueChange={(val) => setSelectedAddons(val)}
                                                placeholder={translations.selectaddon}
                                            />
                                        </div>
                                        <div className="form-group"></div>
                                    </div>
                                </>
                            ) : (
                                <>
                                    {/* Free Plan Name and Type */}
                                    <div className="form-row">
                                        <div className="form-group">
                                            <label htmlFor="freePlanName">{translations.planname}</label>
                                            <input
                                                type="text"
                                                id="freePlanName"
                                                value={translations.freeplan}
                                                readOnly
                                                disabled
                                            />
                                        </div>
                                        <div className="form-group">
                                            <label htmlFor="freePlanType">{translations.plantype}</label>
                                            <input
                                                type="text"
                                                id="freePlanType"
                                                value={translations.Free}
                                                readOnly
                                                disabled
                                            />
                                        </div>
                                    </div>

                                    {/* Duration Type and Duration Value */}
                                    <div className="form-row">
                                        <div className="form-group">
                                            <Dropdown
                                                label={translations.durationtype}
                                                options={durationTypes}
                                                labelKey="name"
                                                valueKey="id"
                                                selectedValue={freeDurationType}
                                                onValueChange={(value) => setFreeDurationType(value)}
                                                placeholder={translations.selectdurationtype}
                                            />
                                        </div>
                                        <div className="form-group">
                                            <label htmlFor="freeDurationValue">{translations.duration}</label>
                                            <input
                                                type="number"
                                                id="freeDurationValue"
                                                placeholder={translations.enterduration}
                                                min="1"
                                                required
                                                autoComplete="off"
                                                value={freeDurationValue}
                                                onChange={(e) => {
                                                    const value = e.target.value;
                                                    if (/^\d*$/.test(value)) {
                                                        setFreeDurationValue(value);
                                                    }
                                                }}
                                            />
                                        </div>
                                    </div>

                                    {/* Plan Access (Limited / Unlimited) */}
                                    <div className="form-row">
                                        <div className="form-group">
                                            <label>{translations.planaccess}</label>
                                            <div className="radio-group">
                                                {planAccessOptions.map((access) => (
                                                    <label key={access.id} className="radio-label">
                                                        <input
                                                            type="radio"
                                                            name="freePlanAccess"
                                                            value={access.id}
                                                            checked={freePlanAccess === access.id}
                                                            onChange={(e) => setFreePlanAccess(e.target.value)}
                                                            required
                                                        />
                                                        <span>{access.name}</span>
                                                    </label>
                                                ))}
                                            </div>
                                        </div>
                                        <div className="form-group"></div>
                                    </div>

                                    {/* Plan Limits (if limited) */}
                                    {freePlanAccess === "limited" && (
                                        <div className="form-group plan-limits-group">
                                            {freePlanLimits.map((limit, index) => (
                                                <div key={index} className="plan-limits-row">
                                                    <div className="plan-limits-page">
                                                        <Dropdown
                                                            selectedValue={limit.page}
                                                            onValueChange={(value) => handlePlanLimitChange(index, 'page', value)}
                                                            label={index === 0 ? translations.Page : ""}
                                                            options={pageOptions}
                                                            labelKey="name"
                                                            valueKey="id"
                                                            placeholder={translations.selectpage}
                                                            required
                                                        />
                                                    </div>
                                                    <div className="plan-limits-limit">
                                                        {index === 0 && <label htmlFor={`free-limit-${index}`}>{translations.Limits}</label>}
                                                        <input
                                                            type="number"
                                                            id={`free-limit-${index}`}
                                                            className="form-control"
                                                            placeholder={translations.enterlimits}
                                                            min="1"
                                                            required
                                                            autoComplete="off"
                                                            value={limit.limit}
                                                            onChange={(e) => {
                                                                const value = e.target.value;
                                                                if (/^\d*$/.test(value)) {
                                                                    handlePlanLimitChange(index, 'limit', value);
                                                                }
                                                            }}
                                                        />
                                                    </div>
                                                    {index === freePlanLimits.length - 1 && (
                                                        <button
                                                            type="button"
                                                            className="btn btn-primary plan-limits-add-btn"
                                                            onClick={addPlanLimit}
                                                            aria-label={translations.addplanlimit}
                                                        >
                                                            <AddIcon />
                                                        </button>
                                                    )}
                                                    {freePlanLimits.length > 1 && (
                                                        <button
                                                            type="button"
                                                            className="btn btn-danger plan-limits-delete-btn"
                                                            onClick={() => removePlanLimit(index)}
                                                            aria-label={translations.remove}
                                                        >
                                                            <DeleteIcon />
                                                        </button>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    {/* Modules Access Section */}
                                    <div className="modules-access-section">
                                        <h6 className="modules-access-heading">{translations.moduleaccess}</h6>
                                        <div className="modules-grid">
                                            {moduleList.map((mod) => (
                                                <div key={mod.key} className="module-item">
                                                    <label htmlFor={`free-module-${mod.key}`}>{mod.label}</label>
                                                    <CustomSwitch
                                                        id={`free-module-${mod.key}`}
                                                        checked={freeModules[mod.key] || false}
                                                        onChange={(e) => handleModuleChange(mod.key, e.target.checked)}
                                                    />
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Start Date */}
                                    <div className="form-row">
                                        <div className="form-group">
                                            <label htmlFor="startDate">{translations.startdate}</label>
                                            <DatePicker
                                                id="startDate"
                                                selected={startDate}
                                                onChange={(date) => setStartDate(date)}
                                                dateFormat="yyyy-MM-dd"
                                                placeholderText={translations.startdateplaceholder}
                                                showYearDropdown
                                                scrollableYearDropdown
                                                autoComplete="off"
                                                dropdownMode="select"
                                                required
                                            />
                                        </div>
                                        <div className="form-group"></div>
                                    </div>
                                </>
                            )}

                            <div className="button-group">
                                <button type="button" className="btn btn-secondary cancelbtn" onClick={handleCancel}>
                                    {translations.cancel}
                                </button>
                                <button type="submit" className="btn btn-success submit-btn" disabled={submitting}>
                                    {submitting ? translations.saving : translations.save}
                                </button>
                            </div>
                        </form>
                    )}
                </div>
            </div>
        </div>
    </>);
};

export default AddSubscription;
