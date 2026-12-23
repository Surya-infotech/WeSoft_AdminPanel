import { useEffect, useState } from 'react';
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import Flag from 'react-world-flags';
import { useLanguage } from '../../Context/LanguageContext';
import { getLanguageOptions, resolveInitialLanguage } from '../../constants/languages';
import { useAuth } from '../../Middleware/Auth';
import '../../Scss/General/signin.scss';
import AlertMessage from '../Custom/AlertMessage';
import WarningModal from '../Custom/WarningModal';
import { getBrowserAndDeviceDetails, getIpAndLocation } from '../../utils/deviceDetails';

const OwnerLogin = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const navigate = useNavigate();
    const location = useLocation();
    const [searchParams, setSearchParams] = useSearchParams();
    const { storetoken, logoutUser, isAuthReady } = useAuth();
    const { language, translations, changeLanguage } = useLanguage();
    const [alertMessage, setAlertMessage] = useState("");
    const BackendPath = import.meta.env.VITE_BACKEND_URL;
    const tokenname = import.meta.env.VITE_AdminTOKEN_NAME;
    const token = localStorage.getItem(tokenname);
    const [warningMessage, setWarningMessage] = useState("");
    const [showWarning, setShowWarning] = useState(false);
    const [isLanguageDropdownVisible, setLanguageDropdownVisible] = useState(false);
    const [selectedLanguage, setSelectedLanguage] = useState(() => language || resolveInitialLanguage());

    useEffect(() => {
        if (language) {
            setSelectedLanguage(language);
        }
    }, [language]);
    const [isLoading, setIsLoading] = useState(false);
    const [formError, setFormError] = useState('');
    const FALLBACK_LOGO = `${import.meta.env.BASE_URL}logo.png`;
    const softwareName = 'SavoryOps';
    const HOME_URL = import.meta.env.VITE_HOME_URL || '/';
    const IS_DEMO_ENABLED = true;
    const DEMO_ADMIN_EMAIL = IS_DEMO_ENABLED ? import.meta.env.VITE_DEMO_ADMIN_EMAIL : '';
    const DEMO_ADMIN_PASSWORD = IS_DEMO_ENABLED ? import.meta.env.VITE_DEMO_ADMIN_PASSWORD : '';


    const languages = getLanguageOptions();

    const toggleLanguageDropdown = () => setLanguageDropdownVisible(!isLanguageDropdownVisible);

    useEffect(() => {
        if (translations.signin) document.title = translations.signin;
    }, [translations]);

    const handleLanguageSelect = (selectedLang) => {
        setSelectedLanguage(selectedLang.name);
        changeLanguage(selectedLang.name);
        setLanguageDropdownVisible(false);
        window.location.reload();
    };

    const handleClickOutside = (event) => {
        const languageDropdown = document.querySelector('.language-dropdown');
        if (languageDropdown && !languageDropdown.contains(event.target)) setLanguageDropdownVisible(false);
    };

    useEffect(() => {
        if (isLanguageDropdownVisible) document.addEventListener('mousedown', handleClickOutside);
        else document.removeEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isLanguageDropdownVisible]);

    useEffect(() => {
        const messageParam = searchParams.get('message');
        if (messageParam) {
            setAlertMessage(decodeURIComponent(messageParam));
            setSearchParams({}, { replace: true });
        } else if (location.state && location.state.message) {
            setAlertMessage(location.state.message);
            navigate(location.pathname, { replace: true });
        }
    }, [location, navigate, searchParams, setSearchParams]);

    useEffect(() => {
        if (!isAuthReady) return;
        const activeToken = localStorage.getItem(tokenname);
        if (!activeToken) return;

        let cancelled = false;
        const checkExistingToken = async () => {
            try {
                const response = await fetch(`${BackendPath}/General/admin/verify-token`, {
                    method: "GET",
                    credentials: "include",
                    headers: { Authorization: `Bearer ${activeToken}`, 'Content-Type': 'application/json', "x-user": "admin" },
                });

                if (cancelled) return;
                if (response.ok) {
                    navigate('/Home/Dashboard');
                } else {
                    logoutUser({ localOnly: true });
                }
            } catch {
                if (!cancelled) {
                    logoutUser({ localOnly: true });
                }
            }
        };

        checkExistingToken();
        return () => {
            cancelled = true;
        };
    }, [BackendPath, navigate, token, logoutUser, tokenname, isAuthReady]);

    const performLogin = async (loginEmail, loginPassword) => {
        setIsLoading(true);
        setFormError('');
        try {
            const { browserdetails, device } = getBrowserAndDeviceDetails();
            let ipaddress = "Unknown";
            let location = "Unknown";
            try {
                const ipLocation = await getIpAndLocation();
                if (ipLocation) {
                    ipaddress = ipLocation.ipaddress || "Unknown";
                    location = ipLocation.location || "Unknown";
                }
            } catch {
                // Fallback to unknown if network lookup fails
            }

            const response = await fetch(`${BackendPath}/General/admin/Signin`, {
                method: 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json', "x-user": "admin" },
                body: JSON.stringify({ email: loginEmail, password: loginPassword, browserdetails, device, ipaddress, location }),
            });

            const data = await response.json();
            if (response.ok) {
                if (ipaddress && ipaddress !== "Unknown") {
                    localStorage.setItem('client_ip', ipaddress);
                }
                storetoken(data.token);
                navigate('/Home/Dashboard');
            } else {
                const errorMessages = {
                    "Invalid Email": translations.Invalidemail,
                    "All fields are required": translations.allfieldrequired,
                    "Invalid Password": translations.invalidpassword,
                };
                setFormError(errorMessages[data.message] || translations.servererror);
            }
        } catch {
            setWarningMessage(translations.servererror);
            setShowWarning(true);
        } finally {
            setIsLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        await performLogin(email, password);
    };

    const handleDemoSuperAdminLogin = async () => {
        if (!IS_DEMO_ENABLED || !DEMO_ADMIN_EMAIL || !DEMO_ADMIN_PASSWORD || isLoading) return;
        setEmail(DEMO_ADMIN_EMAIL);
        setPassword(DEMO_ADMIN_PASSWORD);
        await performLogin(DEMO_ADMIN_EMAIL, DEMO_ADMIN_PASSWORD);
    };


    return (<>
        {showWarning && <WarningModal message={warningMessage} onClose={() => setShowWarning(false)} />}
        {alertMessage && <AlertMessage message={alertMessage} onClose={() => setAlertMessage("")} />}
        <div className="full-page">
            <div className="language-container">
                <div className="language-dropdown" onClick={toggleLanguageDropdown}>
                    <button type="button">
                        <Flag
                            code={languages.find(lang => lang.name === selectedLanguage)?.code}
                            style={{ width: '20px' }}
                            alt={selectedLanguage}
                        />
                        <span className="language-dropdown__name">
                            {languages.find(lang => lang.name === selectedLanguage)?.short || selectedLanguage.substring(0, 3)}
                        </span>
                    </button>
                    {isLanguageDropdownVisible && (
                        <div className="language-dropdown-menu">
                            <ul>
                                {languages.map((language, index) => (
                                    <li
                                        key={index}
                                        className={language.name === selectedLanguage ? 'selected' : ''}
                                        onClick={() => handleLanguageSelect(language)}
                                    >
                                        <Flag code={language.code} style={{ width: '20px' }} alt={language.name} />
                                        <span className="language-dropdown__name">{language.name}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>
            </div>
            <div className="login-container">
                <div className="logo-container">
                    <a href={HOME_URL} className="logo-button">
                        <img
                            src={FALLBACK_LOGO}
                            className="logo"
                            alt={translations.logo}
                        />
                        <h2>{softwareName}</h2>
                    </a>
                </div>
                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label>{translations.Email}</label>
                        <input
                            type="email"
                            placeholder={translations.enteremail}
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />
                    </div>
                    <div className="form-group">
                        <label>{translations.password}</label>
                        <input
                            type="password"
                            placeholder={translations.passwordplaceholder}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                    </div>

                    {formError && <div className="error-message">{formError}</div>}
                    <button type="submit" className="login-button" disabled={isLoading}>
                        {isLoading ? translations.signingin : (translations.signin)}
                    </button>
                    {IS_DEMO_ENABLED && DEMO_ADMIN_EMAIL && DEMO_ADMIN_PASSWORD && (
                        <button
                            type="button"
                            className="demo-button"
                            onClick={handleDemoSuperAdminLogin}
                            disabled={isLoading}
                        >
                            <svg
                                width="16"
                                height="16"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                            </svg>
                            {translations.demoSuperAdmin}
                        </button>
                    )}
                </form>
            </div>
        </div>
    </>);
};

export default OwnerLogin;