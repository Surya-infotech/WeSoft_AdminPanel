import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../Middleware/Auth';
import FormSkeleton from '../../../Pages/Custom/FormSkeleton';
import WarningModal from '../../../Pages/Custom/WarningModal';
import CustomSwitch from '../../../Pages/Custom/CustomSwitch';
import '../../../Scss/Subscription/Coupon/addcoupon.scss';
import MultiDropdown from '../../Dropdown/MultiDropdown';
import { useLanguage } from '../../../Context/LanguageContext';
import CheckToken from '../../../utils/CheckToken';
import HandleUnauthorized from '../../../utils/HandleUnauthorized';
import { formatDuration } from '../../../utils/DurationFormatter';

const MAX_DESCRIPTION_LENGTH = 120;
const MAX_PERCENTAGE_AMOUNT = 99;
const COUPON_CODE_LENGTH = 6;

const getPlanDisplayLabel = (plan, translations) => {
    const name = plan.planname || '';
    if (plan.duration && plan.durationvalue != null && plan.durationvalue !== '') {
        return `${name} (${formatDuration(plan.durationvalue, plan.duration, translations)})`;
    }
    return name;
};

const AddCoupon = () => {
    const navigate = useNavigate();
    const { translations } = useLanguage();
    const { logoutUser } = useAuth();
    const adminPanelBackendPath = import.meta.env.VITE_BACKEND_URL;
    const tokenname = import.meta.env.VITE_AdminTOKEN_NAME;
    const token = localStorage.getItem(tokenname);
    const [warningMessage, setWarningMessage] = useState('');
    const [showWarning, setShowWarning] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [planList, setPlanList] = useState([]);
    const [couponCode, setCouponCode] = useState('');
    const [couponName, setCouponName] = useState('');
    const [couponType, setCouponType] = useState('fixed');
    const [couponAmount, setCouponAmount] = useState('');
    const [description, setDescription] = useState('');
    const [selectedPlans, setSelectedPlans] = useState([]);
    const [showOnFrontend, setShowOnFrontend] = useState(false);
    const [couponLimitType, setCouponLimitType] = useState('unlimited');
    const [couponLimit, setCouponLimit] = useState('');

    useEffect(() => {
        if (translations.addcoupon) document.title = translations.addcoupon;
    }, [translations]);

    useEffect(() => {
        if (!CheckToken(token, logoutUser, navigate)) return;

        const fetchPlans = async () => {
            try {
                const response = await fetch(`${adminPanelBackendPath}/Subscription/GetPlans`, {
                    method: 'GET',
                    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'x-user': 'admin' },
                });
                const data = await response.json();
                if (HandleUnauthorized(data, logoutUser, navigate)) return;
                if (response.ok) {
                    setPlanList(data.plans || data || []);
                } else {
                    setWarningMessage(translations.servererror);
                    setShowWarning(true);
                }
            } catch {
                setWarningMessage(translations.servererror);
                setShowWarning(true);
            }
        };

        fetchPlans();
    }, [token, navigate, logoutUser, adminPanelBackendPath, translations]);

    const couponTypes = [
        { id: 'fixed', name: translations.fixed },
        { id: 'percentage', name: translations.percentage },
    ];

    const couponLimitOptions = [
        { id: 'limited', name: translations.Limited },
        { id: 'unlimited', name: translations.Unlimited },
    ];

    const isSelectablePlan = (plan) => {
        const type = (plan.plantype || '').toLowerCase();
        return type !== 'free' && type !== 'limited';
    };

    const selectablePlans = useMemo(
        () => planList.filter(isSelectablePlan),
        [planList]
    );

    const planOptions = useMemo(
        () =>
            selectablePlans.map((plan) => ({
                label: getPlanDisplayLabel(plan, translations),
                value: plan.planid,
            })),
        [selectablePlans, translations]
    );

    useEffect(() => {
        setSelectedPlans((prev) =>
            prev.filter((selected) =>
                selectablePlans.some((plan) => plan.planid === selected.planid)
            )
        );
    }, [selectablePlans]);

    const handlePlanSelection = (value) => {
        setSelectedPlans(
            value?.map((item) => {
                const plan = selectablePlans.find((p) => p.planid === item.value);
                return {
                    planid: item.value,
                    planname: plan?.planname || item.label,
                };
            }) || []
        );
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!CheckToken(token, logoutUser, navigate)) return;

        if (couponCode.trim().length !== COUPON_CODE_LENGTH) {
            setWarningMessage(translations.couponcodelengthsix);
            setShowWarning(true);
            return;
        }

        if (!selectedPlans.length) {
            setWarningMessage(translations.selectplansrequired);
            setShowWarning(true);
            return;
        }

        if (couponType === 'percentage' && Number(couponAmount) > MAX_PERCENTAGE_AMOUNT) {
            setWarningMessage(translations.couponamountpercentagemax);
            setShowWarning(true);
            return;
        }

        if (couponLimitType === 'limited') {
            const parsedLimit = Number(couponLimit);
            if (!couponLimit || Number.isNaN(parsedLimit) || parsedLimit <= 0) {
                setWarningMessage(translations.couponlimitrequired);
                setShowWarning(true);
                return;
            }
        }

        setIsLoading(true);
        try {
            const response = await fetch(`${adminPanelBackendPath}/Subscription/AddCoupon`, {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json',
                    'x-user': 'admin',
                },
                body: JSON.stringify({
                    couponcode: couponCode.trim(),
                    couponname: couponName.trim(),
                    coupontype: couponType,
                    couponamount: Number(couponAmount),
                    description: description.trim(),
                    plans: selectedPlans,
                    showonfrontend: showOnFrontend,
                    couponlimittype: couponLimitType,
                    couponlimit: couponLimitType === 'limited' ? Number(couponLimit) : null,
                }),
            });

            const data = await response.json();
            if (HandleUnauthorized(data, logoutUser, navigate)) return;

            if (response.ok) {
                navigate('/Subscription/Coupon', { state: { message: translations.addcouponsuccessfull } });
            } else {
                const errorMessages = {
                    'All fields are required': translations.allfieldrequired,
                    'Coupon code already exists': translations.couponcodealreadyexists,
                    'At least one plan is required': translations.selectplansrequired,
                    'Coupon amount cannot be greater than 99%': translations.couponamountpercentagemax,
                    'Coupon limit is required': translations.couponlimitrequired,
                    'Server error': translations.servererror,
                };
                setWarningMessage(errorMessages[data.message] || translations.servererror);
                setShowWarning(true);
            }
        } catch {
            setWarningMessage(translations.servererror);
            setShowWarning(true);
        } finally {
            setIsLoading(false);
        }
    };

    const handleCancel = () => navigate('/Subscription/Coupon');

    return (
        <>
            {showWarning && <WarningModal message={warningMessage} onClose={() => setShowWarning(false)} />}
            <div className="AddCoupon-container">
                <div className="Addcoupon-container">
                    <h6 className="Addcoupon-headingname">{translations.addcoupon}</h6>
                    <div className="Addcoupon-form-container">
                        {isLoading ? (
                            <FormSkeleton fields={6} />
                        ) : (
                            <form onSubmit={handleSubmit}>
                                <div className="form-row">
                                    <div className="form-group">
                                        <label htmlFor="couponName">{translations.couponname}</label>
                                        <input
                                            type="text"
                                            id="couponName"
                                            placeholder={translations.entercouponname}
                                            required
                                            autoComplete="off"
                                            value={couponName}
                                            onChange={(e) => {
                                                const value = e.target.value;
                                                if (value.length === 1 && value === ' ') return;
                                                setCouponName(value);
                                            }}
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label htmlFor="couponCode">{translations.couponcode}</label>
                                        <input
                                            type="text"
                                            id="couponCode"
                                            placeholder={translations.entercouponcode}
                                            required
                                            minLength={COUPON_CODE_LENGTH}
                                            maxLength={COUPON_CODE_LENGTH}
                                            autoComplete="off"
                                            value={couponCode}
                                            onChange={(e) => {
                                                const value = e.target.value;
                                                if (value.length === 1 && value === ' ') return;
                                                setCouponCode(value.slice(0, COUPON_CODE_LENGTH));
                                            }}
                                        />
                                    </div>
                                </div>
                                <div className="form-row">
                                    <div className="form-group">
                                        <label>{translations.coupontype}</label>
                                        <div className="radio-group">
                                            {couponTypes.map((type) => (
                                                <label key={type.id} className="radio-label">
                                                    <input
                                                        type="radio"
                                                        name="couponType"
                                                        value={type.id}
                                                        checked={couponType === type.id}
                                                        onChange={(e) => {
                                                            setCouponType(e.target.value);
                                                            setCouponAmount('');
                                                        }}
                                                        required
                                                    />
                                                    <span>{type.name}</span>
                                                </label>
                                            ))}
                                        </div>
                                    </div>
                                    <div className="form-group">
                                        <label htmlFor="couponAmount">
                                            {translations.couponamount}
                                            {couponType === 'percentage' && <span className="percentage-sign"> (%)</span>}
                                        </label>
                                        <input
                                            type="number"
                                            id="couponAmount"
                                            placeholder={translations.entercouponamount}
                                            min="0"
                                            step={couponType === 'percentage' ? '0.01' : '0.01'}
                                            max={couponType === 'percentage' ? String(MAX_PERCENTAGE_AMOUNT) : undefined}
                                            required
                                            autoComplete="off"
                                            value={couponAmount}
                                            onChange={(e) => {
                                                const value = e.target.value;
                                                if (couponType === 'percentage') {
                                                    if (/^\d*\.?\d*$/.test(value) && (value === '' || parseFloat(value) <= MAX_PERCENTAGE_AMOUNT)) {
                                                        setCouponAmount(value);
                                                    }
                                                } else if (/^\d*\.?\d*$/.test(value)) {
                                                    setCouponAmount(value);
                                                }
                                            }}
                                        />
                                    </div>
                                </div>
                                <div className="form-row">
                                    <div className="form-group">
                                        <MultiDropdown
                                            label={translations.plans}
                                            options={planOptions}
                                            labelKey="label"
                                            valueKey="value"
                                            selectedValue={selectedPlans.map((plan) => {
                                                const fullPlan = selectablePlans.find((p) => p.planid === plan.planid);
                                                return {
                                                    label: fullPlan
                                                        ? getPlanDisplayLabel(fullPlan, translations)
                                                        : plan.planname,
                                                    value: plan.planid,
                                                };
                                            })}
                                            onValueChange={handlePlanSelection}
                                            placeholder={translations.selectplans}
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label>{translations.showonfrontend}</label>
                                        <CustomSwitch
                                            checked={showOnFrontend}
                                            onChange={(e) => setShowOnFrontend(e.target.checked)}
                                        />
                                    </div>
                                </div>
                                <div className="form-row">
                                    <div className="form-group">
                                        <label>{translations.couponlimit}</label>
                                        <div className="radio-group">
                                            {couponLimitOptions.map((type) => (
                                                <label key={type.id} className="radio-label">
                                                    <input
                                                        type="radio"
                                                        name="couponLimitType"
                                                        value={type.id}
                                                        checked={couponLimitType === type.id}
                                                        onChange={(e) => {
                                                            setCouponLimitType(e.target.value);
                                                            if (e.target.value === 'unlimited') {
                                                                setCouponLimit('');
                                                            }
                                                        }}
                                                        required
                                                    />
                                                    <span>{type.name}</span>
                                                </label>
                                            ))}
                                        </div>
                                    </div>
                                    {couponLimitType === 'limited' ? (
                                        <div className="form-group">
                                            <label htmlFor="couponLimit">{translations.limit}</label>
                                            <input
                                                type="number"
                                                id="couponLimit"
                                                placeholder={translations.entercouponlimit}
                                                min="1"
                                                step="1"
                                                required
                                                autoComplete="off"
                                                value={couponLimit}
                                                onChange={(e) => {
                                                    const value = e.target.value;
                                                    if (/^[1-9]\d*$/.test(value) || value === '') {
                                                        setCouponLimit(value);
                                                    }
                                                }}
                                            />
                                        </div>
                                    ) : (
                                        <div className="form-group empty-group"></div>
                                    )}
                                </div>
                                <div className="form-row">
                                    <div className="form-group">
                                        <label htmlFor="description">{translations.Description}</label>
                                        <textarea
                                            id="description"
                                            className="form-control"
                                            placeholder={translations.enterdescription}
                                            rows={2}
                                            required
                                            autoComplete="off"
                                            maxLength={MAX_DESCRIPTION_LENGTH}
                                            value={description}
                                            onChange={(e) => {
                                                const value = e.target.value;
                                                if (value.length === 1 && value === ' ') return;
                                                if (value.length <= MAX_DESCRIPTION_LENGTH) {
                                                    setDescription(value);
                                                }
                                            }}
                                        />
                                        <div className={`description-counter ${description.length >= MAX_DESCRIPTION_LENGTH ? 'max-reached' : ''}`}>
                                            {description.length}/{MAX_DESCRIPTION_LENGTH}
                                        </div>
                                    </div>
                                </div>
                                <div className="button-group">
                                    <button type="button" className="btn btn-secondary cancelbtn" onClick={handleCancel} disabled={isLoading}>
                                        {translations.cancel}
                                    </button>
                                    <button type="submit" className="btn btn-success submit-btn" disabled={isLoading}>
                                        {translations.save}
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
};

export default AddCoupon;