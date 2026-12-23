import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../../../Context/LanguageContext';
import { useAuth } from '../../../Middleware/Auth';
import AlertMessage from '../../../Pages/Custom/AlertMessage';
import FormSkeleton from '../../../Pages/Custom/FormSkeleton';
import WarningModal from '../../../Pages/Custom/WarningModal';
import CustomSwitch from '../../../Pages/Custom/CustomSwitch';
import Dropdown from '../../Dropdown/Dropdown';
import '../../../Scss/System/Setting/paymentgatewaysetting.scss';
import CheckToken from '../../../utils/CheckToken';
import HandleUnauthorized from '../../../utils/HandleUnauthorized';

const PaymentGatewaySetting = () => {
    const navigate = useNavigate();
    const { logoutUser } = useAuth();
    const { translations } = useLanguage();
    const adminPanelBackendPath = import.meta.env.VITE_BACKEND_URL;
    const tokenname = import.meta.env.VITE_AdminTOKEN_NAME;
    const token = localStorage.getItem(tokenname);

    const [activeGateway, setActiveGateway] = useState('razorpay');

    // Razorpay state
    const [razorpayKeyId, setRazorpayKeyId] = useState('');
    const [razorpayKeySecret, setRazorpayKeySecret] = useState('');
    const [razorpayMode, setRazorpayMode] = useState('sandbox');
    const [razorpayStatus, setRazorpayStatus] = useState(true);

    // Paypal state
    const [paypalClientId, setPaypalClientId] = useState('');
    const [paypalSecretKey, setPaypalSecretKey] = useState('');
    const [paypalMode, setPaypalMode] = useState('sandbox');
    const [paypalStatus, setPaypalStatus] = useState(true);

    // Stripe state
    const [stripePublishableKey, setStripePublishableKey] = useState('');
    const [stripeSecretKey, setStripeSecretKey] = useState('');
    const [stripeMode, setStripeMode] = useState('sandbox');
    const [stripeStatus, setStripeStatus] = useState(true);

    const modeOptions = [
        { label: translations.sandbox, value: 'sandbox' },
        { label: translations.live, value: 'live' },
    ];

    const [loading, setLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [warningMessage, setWarningMessage] = useState('');
    const [showWarning, setShowWarning] = useState(false);
    const [successMessage, setSuccessMessage] = useState('');

    useEffect(() => {
        if (!CheckToken(token, logoutUser, navigate)) return;

        const fetchPaymentGatewaySettings = async () => {
            try {
                setLoading(true);
                const response = await fetch(`${adminPanelBackendPath}/System/GetPaymentGatewaySetting`, {
                    method: 'GET',
                    headers: {
                        Authorization: `Bearer ${token}`,
                        'Content-Type': 'application/json',
                        'x-user': 'admin',
                    },
                });
                const data = await response.json();
                if (HandleUnauthorized(data, logoutUser, navigate)) return;

                if (response.ok && data) {
                    if (data.razorpay) {
                        setRazorpayKeyId(data.razorpay.razorpay_key_id || '');
                        setRazorpayKeySecret(data.razorpay.razorpay_key_secret || '');
                        setRazorpayMode(data.razorpay.razorpay_mode || 'sandbox');
                        setRazorpayStatus(data.razorpay.status ?? true);
                    }
                    if (data.paypal) {
                        setPaypalClientId(data.paypal.paypal_client_id || '');
                        setPaypalSecretKey(data.paypal.paypal_secret_key || '');
                        setPaypalMode(data.paypal.paypal_mode || 'sandbox');
                        setPaypalStatus(data.paypal.status ?? true);
                    }
                    if (data.stripe) {
                        setStripePublishableKey(data.stripe.stripe_publishable_key || '');
                        setStripeSecretKey(data.stripe.stripe_secret_key || '');
                        setStripeMode(data.stripe.stripe_mode || 'sandbox');
                        setStripeStatus(data.stripe.status ?? true);
                    }
                }
            } catch {
                setWarningMessage(translations.servererror);
                setShowWarning(true);
            } finally {
                setLoading(false);
            }
        };

        fetchPaymentGatewaySettings();
    }, [token, navigate, logoutUser, adminPanelBackendPath, translations]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!CheckToken(token, logoutUser, navigate)) return;

        try {
            setIsSaving(true);
            let payload;
            if (activeGateway === 'razorpay') {
                payload = {
                    gateway: 'razorpay',
                    razorpay_key_id: razorpayKeyId.trim(),
                    razorpay_key_secret: razorpayKeySecret.trim(),
                    razorpay_mode: razorpayMode,
                    status: Boolean(razorpayStatus),
                };
            } else if (activeGateway === 'paypal') {
                payload = {
                    gateway: 'paypal',
                    paypal_client_id: paypalClientId.trim(),
                    paypal_secret_key: paypalSecretKey.trim(),
                    paypal_mode: paypalMode,
                    status: Boolean(paypalStatus),
                };
            } else if (activeGateway === 'stripe') {
                payload = {
                    gateway: 'stripe',
                    stripe_publishable_key: stripePublishableKey.trim(),
                    stripe_secret_key: stripeSecretKey.trim(),
                    stripe_mode: stripeMode,
                    status: Boolean(stripeStatus),
                };
            }

            const response = await fetch(`${adminPanelBackendPath}/System/UpdatePaymentGatewaySetting`, {
                method: 'PUT',
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json',
                    'x-user': 'admin',
                },
                body: JSON.stringify(payload),
            });

            const data = await response.json();
            if (HandleUnauthorized(data, logoutUser, navigate)) return;

            if (response.ok) {
                if (data.razorpay) {
                    setRazorpayKeyId(data.razorpay.razorpay_key_id || '');
                    setRazorpayKeySecret(data.razorpay.razorpay_key_secret || '');
                    setRazorpayMode(data.razorpay.razorpay_mode || 'sandbox');
                    setRazorpayStatus(data.razorpay.status ?? true);
                }
                if (data.paypal) {
                    setPaypalClientId(data.paypal.paypal_client_id || '');
                    setPaypalSecretKey(data.paypal.paypal_secret_key || '');
                    setPaypalMode(data.paypal.paypal_mode || 'sandbox');
                    setPaypalStatus(data.paypal.status ?? true);
                }
                if (data.stripe) {
                    setStripePublishableKey(data.stripe.stripe_publishable_key || '');
                    setStripeSecretKey(data.stripe.stripe_secret_key || '');
                    setStripeMode(data.stripe.stripe_mode || 'sandbox');
                    setStripeStatus(data.stripe.status ?? true);
                }
                setSuccessMessage(translations.updatepaymentgatewaysuccessfull);
            } else {
                const errorMessages = {
                    'Server error': translations.servererror,
                    'All fields are required': translations.allfieldrequired,
                };
                setWarningMessage(errorMessages[data.message] || translations.servererror);
                setShowWarning(true);
            }
        } catch {
            setWarningMessage(translations.servererror);
            setShowWarning(true);
        } finally {
            setIsSaving(false);
        }
    };

    const handleWarningClose = () => setShowWarning(false);
    const handleCloseAlert = () => setSuccessMessage('');

    return (
        <>
            {showWarning && <WarningModal message={warningMessage} onClose={handleWarningClose} />}
            {successMessage && <AlertMessage message={successMessage} onClose={handleCloseAlert} />}

            <div className="PaymentGatewaySetting-container">
                <div className="gateway-subtabs">
                    <button
                        type="button"
                        className={`gateway-subtab-btn ${activeGateway === 'razorpay' ? 'active' : ''}`}
                        onClick={() => setActiveGateway('razorpay')}
                    >
                        <span className="gateway-tab-icon razorpay-icon" aria-hidden="true">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M22.436 0l-11.91 7.773-1.174 4.276 6.625-4.297L11.65 24h4.391l6.395-24zM14.26 10.098L3.389 17.166 1.564 24h9.008l3.688-13.902Z" />
                            </svg>
                        </span>
                        <span className="gateway-tab-name">{translations.razorpay}</span>
                    </button>
                    <button
                        type="button"
                        className={`gateway-subtab-btn ${activeGateway === 'paypal' ? 'active' : ''}`}
                        onClick={() => setActiveGateway('paypal')}
                    >
                        <span className="gateway-tab-icon paypal-icon" aria-hidden="true">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M15.607 4.653H8.941L6.645 19.251H1.82L4.862 0h7.995c3.754 0 6.375 2.294 6.473 5.513-.648-.478-2.105-.86-3.722-.86m6.57 5.546c0 3.41-3.01 6.853-6.958 6.853h-2.493L11.595 24H6.74l1.845-11.538h3.592c4.208 0 7.346-3.634 7.153-6.949a5.24 5.24 0 0 1 2.848 4.686M9.653 5.546h6.408c.907 0 1.942.222 2.363.541-.195 2.741-2.655 5.483-6.441 5.483H8.714Z" />
                            </svg>
                        </span>
                        <span className="gateway-tab-name">{translations.paypal}</span>
                    </button>
                    <button
                        type="button"
                        className={`gateway-subtab-btn ${activeGateway === 'stripe' ? 'active' : ''}`}
                        onClick={() => setActiveGateway('stripe')}
                    >
                        <span className="gateway-tab-icon stripe-icon" aria-hidden="true">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M13.976 9.15c-2.172-.806-3.356-1.426-3.356-2.409 0-.831.683-1.305 1.901-1.305 2.227 0 4.515.858 6.09 1.631l.89-5.494C18.252.975 15.697 0 12.165 0 9.667 0 7.589.654 6.104 1.872 4.56 3.147 3.757 4.992 3.757 7.218c0 4.039 2.467 5.76 6.476 7.219 2.585.92 3.445 1.574 3.445 2.583 0 .98-.84 1.545-2.354 1.545-1.875 0-4.965-.921-6.99-2.109l-.9 5.555C5.175 22.99 8.385 24 11.714 24c2.641 0 4.843-.624 6.328-1.813 1.664-1.305 2.525-3.236 2.525-5.732 0-4.128-2.524-5.851-6.594-7.305h.003z" />
                            </svg>
                        </span>
                        <span className="gateway-tab-name">{translations.stripe}</span>
                    </button>
                </div>

                {loading ? (
                    <FormSkeleton fields={6} />
                ) : (
                    <>
                        {activeGateway === 'razorpay' && (
                            <div className="gateway-card">
                                <form onSubmit={handleSubmit}>
                                    <div className="form-row">
                                        <div className="form-group">
                                            <label htmlFor="razorpay-status">{translations.status}</label>
                                            <CustomSwitch
                                                checked={razorpayStatus}
                                                onChange={(e) => setRazorpayStatus(e.target.checked)}
                                            />
                                        </div>

                                        <div className="form-group">
                                            <Dropdown
                                                selectedValue={razorpayMode}
                                                onValueChange={(val) => setRazorpayMode(val)}
                                                label={translations.razorpaymode}
                                                options={modeOptions}
                                                labelKey="label"
                                                valueKey="value"
                                                placeholder={translations.razorpaymode}
                                                showSearch={false}
                                            />
                                        </div>
                                    </div>

                                    <div className="form-row">
                                        <div className="form-group">
                                            <label htmlFor="razorpay-key-id">{translations.razorpaykeyid}</label>
                                            <input
                                                type="text"
                                                id="razorpay-key-id"
                                                placeholder={translations.enterrazorpaykeyid}
                                                value={razorpayKeyId}
                                                onChange={(e) => {
                                                    const value = e.target.value;
                                                    if (value.length === 1 && value === ' ') return;
                                                    setRazorpayKeyId(value);
                                                }}
                                                autoComplete="off"
                                            />
                                        </div>

                                        <div className="form-group">
                                            <label htmlFor="razorpay-key-secret">{translations.razorpaykeysecret}</label>
                                            <input
                                                type="text"
                                                id="razorpay-key-secret"
                                                placeholder={translations.enterrazorpaykeysecret}
                                                value={razorpayKeySecret}
                                                onChange={(e) => {
                                                    const value = e.target.value;
                                                    if (value.length === 1 && value === ' ') return;
                                                    setRazorpayKeySecret(value);
                                                }}
                                                autoComplete="off"
                                            />
                                        </div>
                                    </div>

                                    <div className="button-group">
                                        <button
                                            type="submit"
                                            className="btn btn-success submit-btn"
                                            disabled={isSaving}
                                        >
                                            {isSaving ? translations.saving : translations.save}
                                        </button>
                                    </div>
                                </form>
                            </div>
                        )}

                        {activeGateway === 'paypal' && (
                            <div className="gateway-card">
                                <form onSubmit={handleSubmit}>
                                    <div className="form-row">
                                        <div className="form-group">
                                            <label htmlFor="paypal-status">{translations.status}</label>
                                            <CustomSwitch
                                                checked={paypalStatus}
                                                onChange={(e) => setPaypalStatus(e.target.checked)}
                                            />
                                        </div>

                                        <div className="form-group">
                                            <Dropdown
                                                selectedValue={paypalMode}
                                                onValueChange={(val) => setPaypalMode(val)}
                                                label={translations.paypalmode}
                                                options={modeOptions}
                                                labelKey="label"
                                                valueKey="value"
                                                placeholder={translations.paypalmode}
                                                showSearch={false}
                                            />
                                        </div>
                                    </div>

                                    <div className="form-row">
                                        <div className="form-group">
                                            <label htmlFor="paypal-client-id">{translations.paypalclientid}</label>
                                            <input
                                                type="text"
                                                id="paypal-client-id"
                                                placeholder={translations.enterpaypalclientid}
                                                value={paypalClientId}
                                                onChange={(e) => {
                                                    const value = e.target.value;
                                                    if (value.length === 1 && value === ' ') return;
                                                    setPaypalClientId(value);
                                                }}
                                                autoComplete="off"
                                            />
                                        </div>

                                        <div className="form-group">
                                            <label htmlFor="paypal-secret-key">{translations.paypalsecretkey}</label>
                                            <input
                                                type="text"
                                                id="paypal-secret-key"
                                                placeholder={translations.enterpaypalsecretkey}
                                                value={paypalSecretKey}
                                                onChange={(e) => {
                                                    const value = e.target.value;
                                                    if (value.length === 1 && value === ' ') return;
                                                    setPaypalSecretKey(value);
                                                }}
                                                autoComplete="off"
                                            />
                                        </div>
                                    </div>

                                    <div className="button-group">
                                        <button
                                            type="submit"
                                            className="btn btn-success submit-btn"
                                            disabled={isSaving}
                                        >
                                            {isSaving ? translations.saving : translations.save}
                                        </button>
                                    </div>
                                </form>
                            </div>
                        )}

                        {activeGateway === 'stripe' && (
                            <div className="gateway-card">
                                <form onSubmit={handleSubmit}>
                                    <div className="form-row">
                                        <div className="form-group">
                                            <label htmlFor="stripe-status">{translations.status}</label>
                                            <CustomSwitch
                                                checked={stripeStatus}
                                                onChange={(e) => setStripeStatus(e.target.checked)}
                                            />
                                        </div>

                                        <div className="form-group">
                                            <Dropdown
                                                selectedValue={stripeMode}
                                                onValueChange={(val) => setStripeMode(val)}
                                                label={translations.stripemode}
                                                options={modeOptions}
                                                labelKey="label"
                                                valueKey="value"
                                                placeholder={translations.stripemode}
                                                showSearch={false}
                                            />
                                        </div>
                                    </div>

                                    <div className="form-row">
                                        <div className="form-group">
                                            <label htmlFor="stripe-publishable-key">{translations.stripepublishablekey}</label>
                                            <input
                                                type="text"
                                                id="stripe-publishable-key"
                                                placeholder={translations.enterstripepublishablekey}
                                                value={stripePublishableKey}
                                                onChange={(e) => {
                                                    const value = e.target.value;
                                                    if (value.length === 1 && value === ' ') return;
                                                    setStripePublishableKey(value);
                                                }}
                                                autoComplete="off"
                                            />
                                        </div>

                                        <div className="form-group">
                                            <label htmlFor="stripe-secret-key">{translations.stripesecretkey}</label>
                                            <input
                                                type="text"
                                                id="stripe-secret-key"
                                                placeholder={translations.enterstripesecretkey}
                                                value={stripeSecretKey}
                                                onChange={(e) => {
                                                    const value = e.target.value;
                                                    if (value.length === 1 && value === ' ') return;
                                                    setStripeSecretKey(value);
                                                }}
                                                autoComplete="off"
                                            />
                                        </div>
                                    </div>

                                    <div className="button-group">
                                        <button
                                            type="submit"
                                            className="btn btn-success submit-btn"
                                            disabled={isSaving}
                                        >
                                            {isSaving ? translations.saving : translations.save}
                                        </button>
                                    </div>
                                </form>
                            </div>
                        )}
                    </>
                )}
            </div>
        </>
    );
};

export default PaymentGatewaySetting;