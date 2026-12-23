import { useEffect, useState } from 'react';
import { useNavigate, useParams } from "react-router-dom";
import CustomSwitch from '../../../Pages/Custom/CustomSwitch';
import DeleteIcon from '@mui/icons-material/Delete';
import AddIcon from '@mui/icons-material/Add';
import { useAuth } from '../../../Middleware/Auth';
import WarningModal from '../../../Pages/Custom/WarningModal';
import FormSkeleton from '../../../Pages/Custom/FormSkeleton';
import "../../../Scss/Subscription/Plan/addplan.scss";
import Dropdown from '../../Dropdown/Dropdown';
import MultiDropdown from '../../Dropdown/MultiDropdown';
import CheckToken from '../../../utils/CheckToken';
import HandleUnauthorized from '../../../utils/HandleUnauthorized';
import { useLanguage } from '../../../Context/LanguageContext';
import { formatTaxPrice } from '../../../utils/CurrencyFormatter';
import { getDefaultModulesState, getModuleDefs, normalizeModulesFromRecord } from '../../../utils/PlanUtils';

const EditPlan = () => {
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
    const [planName, setPlanName] = useState("");
    const [planType, setPlanType] = useState("paid");
    const [planAccess, setPlanAccess] = useState("limited");
    const [price, setPrice] = useState("");
    const [durationType, setDurationType] = useState("");
    const [duration, setDuration] = useState("");
    const [sortOrder, setSortOrder] = useState("");
    const [discountEnabled, setDiscountEnabled] = useState(false);
    const [discountType, setDiscountType] = useState("percentage");
    const [discount, setDiscount] = useState("");
    const [taxList, setTaxList] = useState([]);
    const [currency, setCurrency] = useState(null);
    const [selectedTax, setSelectedTax] = useState([]);
    const [planLimits, setPlanLimits] = useState([{ page: "", limit: "" }]);
    const [planTaxes, setPlanTaxes] = useState([]);
    const [isMostPopular, setIsMostPopular] = useState(false);
    const [modules, setModules] = useState(() => getDefaultModulesState());

    const moduleList = getModuleDefs(translations);

    const handleModuleChange = (key, value) => {
        setModules(prev => ({ ...prev, [key]: value }));
    };

    useEffect(() => {
        if (translations.editplan) document.title = translations.editplan;
    }, [translations]);

    useEffect(() => {
        if (!CheckToken(token, logoutUser, navigate)) return;
        fetchTaxes();
        fetchPlanDetails();
    }, [token, logoutUser, navigate, adminPanelBackendPath, id]);

    useEffect(() => {
        if (planTaxes.length > 0 && taxList.length > 0) {
            const enrichedTaxes = planTaxes
                .filter(tax => taxList.some(t => t.taxid === tax.taxid))
                .map(tax => {
                    const fullTax = taxList.find(t => t.taxid === tax.taxid);
                    return {
                        taxid: tax.taxid,
                        taxname: tax.taxname,
                        taxtype: fullTax ? fullTax.taxtype : "",
                        price: fullTax ? fullTax.price : ""
                    };
                });
            setSelectedTax(enrichedTaxes);
        } else if (planTaxes.length > 0 && taxList.length === 0) {
            setSelectedTax([]);
        } else if (planTaxes.length === 0) {
            setSelectedTax([]);
        }
    }, [planTaxes, taxList]);

    useEffect(() => {
        if (planType === "free" || planType === "limited") {
            setPrice("");
            setDiscountEnabled(false);
            setDiscountType("");
            setDiscount("");
            setSelectedTax([]);
            setSortOrder("");
        }
        if (planType === "limited") {
            setDurationType("");
            setDuration("");
            setPlanAccess("limited");
        } else if (planType === "free") {
            if (durationType && !["day", "week"].includes(durationType)) {
                setDurationType("");
            }
        } else if (planType === "paid") {
            if (durationType && !["month", "year"].includes(durationType)) {
                setDurationType("");
            }
        }
    }, [planType, durationType]);

    const fetchTaxes = async () => {
        try {
            const response = await fetch(`${adminPanelBackendPath}/System/GetActiveTaxes`, {
                method: "GET",
                headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "x-user": "admin" },
            });
            const result = await response.json();
            if (HandleUnauthorized(result, logoutUser, navigate)) return;
            if (response.ok) {
                setTaxList(result.taxes || result);
                setCurrency(result.currency || null);
            } else {
                setWarningMessage(translations.servererror);
                setShowWarning(true);
            }
        } catch {
            setWarningMessage(translations.servererror);
            setShowWarning(true);
        }
    };

    const fetchPlanDetails = async () => {
        try {
            setLoading(true);
            const response = await fetch(`${adminPanelBackendPath}/Subscription/EditPlan/${id}`, {
                method: "GET",
                headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "x-user": "admin" },
            });
            const data = await response.json();
            if (HandleUnauthorized(data, logoutUser, navigate)) return;

            if (response.ok) {
                setPlanName(data.planname || "");
                setPlanType(data.plantype || "paid");
                setPlanAccess(data.planaccess || "limited");
                setPrice(data.price || "");
                setDurationType(data.duration || "");
                setDuration(data.durationvalue || "");
                setDiscountEnabled(data.isdiscount || false);
                setDiscountType(data.discounttype || "percentage");
                setDiscount(data.discount || "");
                setIsMostPopular(data.ismostpopular || false);
                setSortOrder(data.sortorder != null ? String(data.sortorder) : "");

                if (data.modules) {
                    setModules(normalizeModulesFromRecord(data.modules));
                }

                if (data.taxes && Array.isArray(data.taxes) && data.taxes.length > 0) {
                    setPlanTaxes(data.taxes);
                } else {
                    setPlanTaxes([]);
                    setSelectedTax([]);
                }

                if (data.planlimits && Array.isArray(data.planlimits) && data.planlimits.length > 0) {
                    const filteredLimits = data.planlimits.filter(l => l.page !== "Employee" && l.page !== "Item");
                    setPlanLimits(filteredLimits.length > 0 ? filteredLimits : [{ page: "", limit: "" }]);
                } else {
                    setPlanLimits([{ page: "", limit: "" }]);
                }
            } else {
                const errorMessages = {
                    "Plan not found": translations.plannotfound,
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

    const planTypes = [
        { id: "paid", name: translations.Paid },
        { id: "free", name: translations.Free },
        { id: "limited", name: translations.Limited }
    ];

    const planAccessOptions = [
        { id: "limited", name: translations.Limited },
        { id: "unlimited", name: translations.Unlimited }
    ];

    const allDurationTypes = [
        { id: "day", name: translations.day },
        { id: "week", name: translations.week },
        { id: "month", name: translations.month },
        { id: "year", name: translations.year }
    ];

    const durationTypes = planType === "free"
        ? allDurationTypes.filter(type => type.id === "day" || type.id === "week")
        : planType === "paid"
            ? allDurationTypes.filter(type => type.id === "month" || type.id === "year")
            : allDurationTypes;

    const discountTypes = [
        { id: "percentage", name: translations.percentage },
        { id: "fixed", name: translations.fixed }
    ];

    const pageOptions = [
        { id: "Business", name: translations.Business },
        { id: "Branch", name: translations.Branches },
        { id: "membership_tiers", name: `${translations.membership} (${translations.Plan})` },
        { id: "memberships", name: `${translations.membership} (${translations.Customer})` },
        { id: "aiassistant", name: translations.aiassistant }
    ];

    const handleWarningClose = () => setShowWarning(false);

    const handleTaxSelection = (value) => {
        setSelectedTax(value?.map(tax => {
            const originalTax = taxList.find(t => t.taxid === tax.value);
            return {
                taxid: tax.value,
                taxname: originalTax ? originalTax.taxname : tax.label.split(' (')[0],
                taxtype: originalTax ? originalTax.taxtype : "",
                price: originalTax ? originalTax.price : ""
            };
        }) || []);
    };

    const handlePlanLimitChange = (index, field, value) => {
        if (field === 'page' && value) {
            const isDuplicate = planLimits.some((limit, i) => i !== index && limit.page === value);
            if (isDuplicate) {
                const pageName = pageOptions.find(opt => opt.id === value)?.name || value;
                setWarningMessage(`${pageName} ${translations.alreadyselected}`);
                setShowWarning(true);
                return;
            }
        }
        const updatedPlanLimits = [...planLimits];
        updatedPlanLimits[index][field] = value;
        setPlanLimits(updatedPlanLimits);
    };

    const addPlanLimit = () => {
        setPlanLimits([...planLimits, { page: "", limit: "" }]);
    };

    const removePlanLimit = (index) => {
        if (planLimits.length > 1) {
            setPlanLimits(planLimits.filter((_, i) => i !== index));
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!CheckToken(token, logoutUser, navigate)) return;

        try {
            const planData = {
                planname: planName,
                plantype: planType,
                planaccess: planAccess,
                price: planType === "paid" ? price : "",
                duration: planType === "limited" ? "" : durationType,
                durationvalue: planType === "limited" ? "" : duration,
                discountEnabled: planType === "paid" ? discountEnabled : false,
                discountType: planType === "paid" && discountEnabled ? discountType : "",
                discount: planType === "paid" && discountEnabled ? discount : "",
                taxdetails: planType === "paid" ? selectedTax : [],
                planLimits: planAccess === "limited" ? planLimits.filter(limit => limit.page && limit.limit) : [],
                modules: modules,
                ismostpopular: planType === "paid" ? isMostPopular : false,
                sortorder: planType === "paid" && sortOrder ? Number(sortOrder) : 0
            };

            const response = await fetch(`${adminPanelBackendPath}/Subscription/UpdatePlan/${id}`, {
                method: "PUT",
                headers: { "Authorization": `Bearer ${token}`, "Content-Type": "application/json", "x-user": "admin" },
                body: JSON.stringify(planData),
            });

            const data = await response.json();
            if (HandleUnauthorized(data, logoutUser, navigate)) return;

            if (response.ok) {
                navigate(`/Subscription/Plan`, { state: { message: translations.updateplansuccessfull } });
            } else {
                const errorMessages = {
                    "Plan name with same duration already exists": translations.plannamewithsamedurationalreadyexists,
                    "Plan type is required": translations.plantyperequired,
                    "Duration Type is required for paid plans": translations.durationtypeforpaidplansrequired,
                    "Duration value is required for paid plans": translations.durationvalueforpaidplansrequired,
                    "Free plan already exists. Only one free plan is allowed": translations.freeplanalreadyexists,
                    'Limited plan already exists. Only one limited plan is allowed': translations.limitedplanalreadyexists,
                    "Tax details are required for paid plan": translations.taxdetailsrequired,
                    "Discount type and discount value are required when discount is enabled": translations.discounttyperequireddiscountvalue,
                    "Plan not found": translations.plannotfound,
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

    const handleCancel = () => navigate(`/Subscription/Plan`);

    return (<>
        {showWarning && <WarningModal message={warningMessage} onClose={handleWarningClose} />}
        <div className="AddPlan-container">
            <div className="Addplan-container">
                <h6 className="Addplan-headingname">{translations.editplan}</h6>
                <div className="Addplan-form-container">
                    {loading ? (
                        <FormSkeleton fields={8} />
                    ) : (
                        <form onSubmit={handleSubmit}>
                            <div className='form-row'>
                                <div className="form-group">
                                    <label htmlFor="planName">{translations.planname}</label>
                                    <input
                                        type="text"
                                        id="planName"
                                        placeholder={translations.enterplanname}
                                        required
                                        autoComplete="off"
                                        value={planName}
                                        onChange={(e) => {
                                            const value = e.target.value;
                                            if (value.length === 1 && value === " ") return;
                                            setPlanName(value);
                                        }}
                                    />
                                </div>
                                <div className="form-group">
                                    <label>{translations.plantype}</label>
                                    <div className="radio-group">
                                        {planTypes.map((type) => (
                                            <label key={type.id} className="radio-label">
                                                <input
                                                    type="radio"
                                                    name="planType"
                                                    value={type.id}
                                                    checked={planType === type.id}
                                                    onChange={(e) => setPlanType(e.target.value)}
                                                    required
                                                />
                                                <span>{type.name}</span>
                                            </label>
                                        ))}
                                    </div>
                                </div>
                            </div>
                            {planType !== "limited" && (
                                <div className='form-row'>
                                    <div className="form-group">
                                        <Dropdown
                                            label={translations.durationtype}
                                            options={durationTypes}
                                            labelKey="name"
                                            valueKey="id"
                                            selectedValue={durationType}
                                            onValueChange={(value) => setDurationType(value)}
                                            placeholder={translations.selectdurationtype}
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label htmlFor="duration">{translations.duration}</label>
                                        <input
                                            type="number"
                                            id="duration"
                                            placeholder={translations.enterduration}
                                            min="1"
                                            max={durationType === "month" ? 11 : undefined}
                                            required
                                            autoComplete="off"
                                            value={duration}
                                            onChange={(e) => {
                                                const value = e.target.value;
                                                if (/^\d*$/.test(value)) {
                                                    const numValue = parseInt(value);
                                                    if (durationType === "month" && numValue > 11) return;
                                                    setDuration(value);
                                                }
                                            }}
                                        />
                                    </div>
                                </div>
                            )}
                            {planType === "paid" && (
                                <>
                                    <div className='form-row'>
                                        <div className="form-group">
                                            <label htmlFor="price">{translations.price}</label>
                                            <input
                                                type="number"
                                                id="price"
                                                placeholder={translations.priceplaceholder}
                                                min="0"
                                                step="0.01"
                                                required={planType === "paid"}
                                                autoComplete="off"
                                                value={price}
                                                onChange={(e) => {
                                                    const value = e.target.value;
                                                    if (/^\d*\.?\d*$/.test(value)) { setPrice(value); }
                                                }}
                                            />
                                        </div>
                                        <div className="form-group">
                                            <MultiDropdown
                                                label={translations.taxname}
                                                options={taxList.map(tax => {
                                                    const formattedPrice = formatTaxPrice(tax.price, tax.taxtype, currency);
                                                    return {
                                                        label: `${tax.taxname} (${formattedPrice})`,
                                                        value: tax.taxid
                                                    };
                                                })}
                                                selectedValue={selectedTax.map(tax => {
                                                    const fullTax = taxList.find(t => t.taxid === tax.taxid);
                                                    if (fullTax) {
                                                        const formattedPrice = formatTaxPrice(fullTax.price, fullTax.taxtype, currency);
                                                        return {
                                                            label: `${tax.taxname} (${formattedPrice})`,
                                                            value: tax.taxid
                                                        };
                                                    }
                                                    return { label: tax.taxname, value: tax.taxid };
                                                })}
                                                onValueChange={handleTaxSelection}
                                                labelKey="label"
                                                valueKey="value"
                                                placeholder={translations.taxselect}
                                            />
                                        </div>
                                    </div>
                                    <div className='form-row'>
                                        <div className="form-group">
                                            <label htmlFor="mostpopular">{translations.mostpopular}</label>
                                            <CustomSwitch checked={isMostPopular} onChange={(e) => setIsMostPopular(e.target.checked)} />
                                        </div>
                                        <div className="form-group">
                                            <label>{translations.discount}</label>
                                            <CustomSwitch
                                                checked={discountEnabled}
                                                onChange={(e) => {
                                                    const isChecked = e.target.checked;
                                                    setDiscountEnabled(isChecked);
                                                    if (!isChecked) {
                                                        setDiscountType("");
                                                        setDiscount("");
                                                    } else if (!discountType) {
                                                        setDiscountType("percentage");
                                                    }
                                                }}
                                            />
                                        </div>
                                    </div>
                                </>
                            )}
                            {discountEnabled && (
                                <div className='form-row'>
                                    <div className="form-group">
                                        <label>{translations.discounttype}</label>
                                        <div className="radio-group">
                                            {discountTypes.map((type) => (
                                                <label key={type.id} className="radio-label">
                                                    <input
                                                        type="radio"
                                                        name="discountType"
                                                        value={type.id}
                                                        checked={discountType === type.id}
                                                        onChange={(e) => {
                                                            setDiscountType(e.target.value);
                                                            setDiscount("");
                                                        }}
                                                        required={discountEnabled}
                                                    />
                                                    <span>{type.name}</span>
                                                </label>
                                            ))}
                                        </div>
                                    </div>
                                    <div className="form-group">
                                        <label htmlFor="discount">{translations.discountvalue}</label>
                                        <input
                                            type="number"
                                            id="discount"
                                            placeholder={translations.enterdiscountvalue}
                                            min="0"
                                            step={discountType === "percentage" ? "0.01" : "1"}
                                            max={discountType === "percentage" ? "100" : undefined}
                                            required={discountEnabled}
                                            autoComplete="off"
                                            value={discount}
                                            onChange={(e) => {
                                                const value = e.target.value;
                                                if (discountType === "percentage") {
                                                    if (/^\d*\.?\d*$/.test(value) && parseFloat(value) <= 100) {
                                                        setDiscount(value);
                                                    }
                                                } else {
                                                    if (/^\d*\.?\d*$/.test(value)) {
                                                        setDiscount(value);
                                                    }
                                                }
                                            }}
                                        />
                                    </div>
                                </div>
                            )}
                            <div className='form-row'>
                                <div className="form-group">
                                    <label>{translations.planaccess}</label>
                                    <div className="radio-group">
                                        {planAccessOptions
                                            .filter(access => !(planType === "limited" && access.id === "unlimited"))
                                            .map((access) => (
                                                <label key={access.id} className="radio-label">
                                                    <input
                                                        type="radio"
                                                        name="planAccess"
                                                        value={access.id}
                                                        checked={planAccess === access.id}
                                                        onChange={(e) => setPlanAccess(e.target.value)}
                                                        required
                                                    />
                                                    <span>{access.name}</span>
                                                </label>
                                            ))}
                                    </div>
                                </div>
                                {planType === "paid" && (
                                    <div className="form-group">
                                        <label htmlFor="sortOrder">{translations.sortorder}</label>
                                        <input
                                            type="number"
                                            id="sortOrder"
                                            placeholder={translations.entersortorder}
                                            min="1"
                                            autoComplete="off"
                                            value={sortOrder}
                                            onChange={(e) => {
                                                const value = e.target.value;
                                                if (/^\d*$/.test(value)) {
                                                    setSortOrder(value);
                                                }
                                            }}
                                        />
                                    </div>
                                )}
                            </div>
                            {planAccess === "limited" && (
                                <div className="form-group plan-limits-group">
                                    {planLimits.length > 0 && planLimits.map((limit, index) => (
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
                                                {index === 0 && <label htmlFor={`plan-limit-${index}`}>{translations.Limits}</label>}
                                                <input
                                                    type="number"
                                                    id={`plan-limit-${index}`}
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
                                            {index === planLimits.length - 1 && (
                                                <button
                                                    type="button"
                                                    className="btn btn-primary plan-limits-add-btn"
                                                    onClick={addPlanLimit}
                                                    aria-label={translations.addplanlimit}
                                                >
                                                    <AddIcon />
                                                </button>
                                            )}
                                            {planLimits.length > 1 && (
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
}

export default EditPlan;