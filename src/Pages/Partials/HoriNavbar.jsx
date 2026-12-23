import LogoutIcon from '@mui/icons-material/Logout';
import PersonIcon from '@mui/icons-material/Person';
import SettingsIcon from '@mui/icons-material/Settings';
import HomeIcon from '@mui/icons-material/Home';
import LockResetIcon from '@mui/icons-material/LockReset';
import HistoryIcon from '@mui/icons-material/History';
import BoltIcon from '@mui/icons-material/Bolt';
import LeaderboardIcon from '@mui/icons-material/Leaderboard';
import WorkspacePremiumIcon from '@mui/icons-material/WorkspacePremium';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import StorefrontIcon from '@mui/icons-material/Storefront';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import FullscreenIcon from '@mui/icons-material/Fullscreen';
import FullscreenExitIcon from '@mui/icons-material/FullscreenExit';
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone';
import SupportAgentIcon from '@mui/icons-material/SupportAgent';
import { isAdminNavLinkActive } from '../../utils/navActiveMatchers';
import { useEffect, useMemo, useState, useCallback } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import Flag from 'react-world-flags';
import { useLanguage } from "../../Context/LanguageContext";
import { getLanguageOptions, resolveInitialLanguage } from "../../constants/languages";
import "../../Scss/Partials/horinavbar.scss";
import profilePlaceholder from '../../assets/profile-placeholder.png';
import Dropdown from '../../Components/Dropdown/Dropdown';
import { useFiscalYear } from '../../Context/FiscalYearContext';

const notifySync = (source = 'HoriNavbar') => {
    try {
        window.dispatchEvent(new CustomEvent('savoryops_notification_received', { detail: { source } }));
        localStorage.setItem('savoryops_notification_sync', `${source}_${Date.now()}`);
    } catch {
        try {
            window.dispatchEvent(new Event('savoryops_notification_received'));
        } catch { /* ignore */ }
    }
};

const HoriNavbar = () => {
    const { fiscalYears, selectedFiscalYear, setSelectedFiscalYear } = useFiscalYear();
    const location = useLocation();
    const navigate = useNavigate();
    const currentPath = location.pathname;

    const showFiscalYearDropdown = [
        '/',
        '/Home/Dashboard',
        '/Reports/TaxReport',
        '/Reports/SubscriptionHistory'
    ].includes(currentPath);

    const [isDropdownVisible, setDropdownVisible] = useState(false);
    const [isLanguageDropdownVisible, setLanguageDropdownVisible] = useState(false);
    const [isQuickMenuVisible, setQuickMenuVisible] = useState(false);
    const [isNotificationVisible, setNotificationVisible] = useState(false);
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const { language, translations, isRtl, changeLanguage } = useLanguage();
    const [selectedLanguage, setSelectedLanguage] = useState(() => language || resolveInitialLanguage());

    useEffect(() => {
        if (language) {
            setSelectedLanguage(language);
        }
    }, [language]);
    const adminPanelBackendPath = import.meta.env.VITE_BACKEND_URL;
    const tokenname = import.meta.env.VITE_AdminTOKEN_NAME;
    const token = localStorage.getItem(tokenname);
    const [adminProfileImage, setAdminProfileImage] = useState(profilePlaceholder);
    const homeNavlink = import.meta.env.VITE_HOME_URL || '/Home/Dashboard';

    const getFullscreenElement = () =>
        document.fullscreenElement ?? document.webkitFullscreenElement ?? null;

    const [isFullscreen, setIsFullscreen] = useState(() => !!getFullscreenElement());

    const sortedLanguages = getLanguageOptions();

    const quickLinks = useMemo(() => [
        { to: "/Home/Dashboard", label: translations.Dashboard, Icon: LeaderboardIcon },
        { to: "/Subscription/Plan", label: translations.Plan, Icon: WorkspacePremiumIcon },
        { to: "/Reports/SubscriptionHistory", label: translations.Subscriptionhistory, Icon: ReceiptLongIcon },
        { to: "/System/Setting", label: translations.Setting, Icon: SettingsIcon },
        { to: "/Home/Business", label: translations.Business, Icon: StorefrontIcon },
        { to: "/Users/Owner", label: translations.Owner, Icon: AccountCircleIcon },
    ], [translations]);

    const toggleDropdown = () => {
        setQuickMenuVisible(false);
        setLanguageDropdownVisible(false);
        setNotificationVisible(false);
        setDropdownVisible((prev) => !prev);
    };
    const toggleLanguageDropdown = () => {
        setDropdownVisible(false);
        setQuickMenuVisible(false);
        setNotificationVisible(false);
        setLanguageDropdownVisible((prev) => !prev);
    };
    const toggleQuickMenu = () => {
        setDropdownVisible(false);
        setLanguageDropdownVisible(false);
        setNotificationVisible(false);
        setQuickMenuVisible((prev) => !prev);
    };

    const fetchNotifications = useCallback(async () => {
        if (!token || !adminPanelBackendPath) return;
        try {
            const response = await fetch(`${adminPanelBackendPath}/General/notifications`, {
                method: 'GET',
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json',
                    'x-user': 'admin',
                },
            });
            if (response.ok) {
                const data = await response.json();
                if (data.success) {
                    setNotifications(data.notifications || []);
                    setUnreadCount(data.unreadCount || 0);
                }
            }
        } catch (err) {
            console.error('[Notifications] Error fetching notifications:', err);
        }
    }, [token, adminPanelBackendPath]);

    useEffect(() => {
        fetchNotifications();
        const handlePush = (e) => {
            if (e?.detail?.source === 'HoriNavbar') return;
            fetchNotifications();
        };
        const handleStorage = (e) => {
            if (e.key === 'savoryops_notification_sync' && !e.newValue?.startsWith('HoriNavbar_')) {
                fetchNotifications();
            }
        };
        window.addEventListener('savoryops_notification_received', handlePush);
        window.addEventListener('storage', handleStorage);
        const interval = setInterval(fetchNotifications, 60000);
        return () => {
            window.removeEventListener('savoryops_notification_received', handlePush);
            window.removeEventListener('storage', handleStorage);
            clearInterval(interval);
        };
    }, [fetchNotifications]);

    const handleNotificationClick = async (item) => {
        if (!item.isRead) {
            try {
                await fetch(`${adminPanelBackendPath}/General/notifications/read/${item._id}`, {
                    method: 'PUT',
                    headers: {
                        Authorization: `Bearer ${token}`,
                        'Content-Type': 'application/json',
                        'x-user': 'admin',
                    },
                });
                setNotifications((prev) =>
                    prev.map((n) => (n._id === item._id ? { ...n, isRead: true } : n))
                );
                setUnreadCount((prev) => Math.max(0, prev - 1));
                notifySync('HoriNavbar');
            } catch (err) {
                console.error('[Notifications] Error marking as read:', err);
            }
        }
        setNotificationVisible(false);
        if (item.url) {
            navigate(item.url);
        }
    };

    const toggleNotification = () => {
        setDropdownVisible(false);
        setQuickMenuVisible(false);
        setLanguageDropdownVisible(false);
        if (!isNotificationVisible) {
            fetchNotifications();
        }
        setNotificationVisible((prev) => !prev);
    };

    const handleLanguageSelect = (selectedLang) => {
        setSelectedLanguage(selectedLang.name);
        changeLanguage(selectedLang.name);
        setLanguageDropdownVisible(false);
        window.location.reload();
    };

    const handleDropdownSelect = () => setDropdownVisible(false);
    const handleQuickLinkSelect = () => setQuickMenuVisible(false);

    const handleClickOutside = (event) => {
        const languageDropdown = document.querySelector('.language-dropdown');
        const profileSection = document.querySelector('.profile-section');
        const profileDropdown = document.querySelector('.profile-dropdown-menu');
        const quickSection = document.querySelector('.quick-menu-section');
        const quickDropdown = document.querySelector('.quick-dropdown-menu');
        const notificationSection = document.querySelector('.notification-section');
        const notificationDropdown = document.querySelector('.notification-dropdown-menu');

        if (languageDropdown && !languageDropdown.contains(event.target)) {
            setLanguageDropdownVisible(false);
        }
        if (
            profileDropdown &&
            !profileDropdown.contains(event.target) &&
            profileSection &&
            !profileSection.contains(event.target)
        ) {
            setDropdownVisible(false);
        }
        if (
            quickDropdown &&
            !quickDropdown.contains(event.target) &&
            quickSection &&
            !quickSection.contains(event.target)
        ) {
            setQuickMenuVisible(false);
        }
        if (
            notificationDropdown &&
            !notificationDropdown.contains(event.target) &&
            notificationSection &&
            !notificationSection.contains(event.target)
        ) {
            setNotificationVisible(false);
        }
    };

    useEffect(() => {
        if (isDropdownVisible || isLanguageDropdownVisible || isQuickMenuVisible || isNotificationVisible) {
            document.addEventListener('mousedown', handleClickOutside);
        } else {
            document.removeEventListener('mousedown', handleClickOutside);
        }
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isDropdownVisible, isLanguageDropdownVisible, isQuickMenuVisible, isNotificationVisible]);

    useEffect(() => {
        const syncFullscreen = () => setIsFullscreen(!!getFullscreenElement());
        document.addEventListener('fullscreenchange', syncFullscreen);
        document.addEventListener('webkitfullscreenchange', syncFullscreen);
        return () => {
            document.removeEventListener('fullscreenchange', syncFullscreen);
            document.removeEventListener('webkitfullscreenchange', syncFullscreen);
        };
    }, []);

    const handleFullscreenToggle = async () => {
        const root = document.documentElement;
        try {
            if (getFullscreenElement()) {
                if (document.exitFullscreen) await document.exitFullscreen();
                else if (document.webkitExitFullscreen) await document.webkitExitFullscreen();
            } else if (root.requestFullscreen) {
                await root.requestFullscreen();
            } else if (root.webkitRequestFullscreen) {
                await root.webkitRequestFullscreen();
            }
        } catch {
            /* User denied, API unsupported, or not allowed from this context */
        }
    };

    useEffect(() => {
        const fetchAdminProfileImage = async () => {
            if (!token) return;
            try {
                const response = await fetch(`${adminPanelBackendPath}/General/admin/GetAdminDetails`, {
                    method: "GET",
                    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "x-user": "admin" },
                });

                const data = await response.json();
                if (data.admin && data.admin.profileimage) {
                    setAdminProfileImage(data.admin.profileimage);
                }
            } catch (error) {
                console.log("Error fetching admin profile image:", error);
            }
        };

        fetchAdminProfileImage();
    }, [adminPanelBackendPath, token]);

    return (<>
        <nav className={`hori-navbar ${isRtl ? 'rtl-horinav' : ''}`} dir={isRtl ? 'rtl' : 'ltr'}>
            {showFiscalYearDropdown && (
                <div className="left-side">
                    <div className="navbar-dropdown-group">
                        <div className="fiscal-year-dropdown-container">
                            <Dropdown
                                options={fiscalYears}
                                selectedValue={selectedFiscalYear}
                                onValueChange={setSelectedFiscalYear}
                                labelKey="fiscalyear"
                                valueKey="fiscalyearid"
                                placeholder={translations.selectfiscalyear}
                                showSearch={false}
                            />
                        </div>
                    </div>
                </div>
            )}
            <div className="right-side">
                <button
                    type="button"
                    className={`hori-navbar__help-btn${isAdminNavLinkActive('/System/HelpCenter', currentPath) ? ' is-active' : ''}`}
                    onClick={() => {
                        setDropdownVisible(false);
                        setLanguageDropdownVisible(false);
                        setQuickMenuVisible(false);
                        setNotificationVisible(false);
                        navigate('/System/HelpCenter');
                    }}
                    title={translations.helpcenter}
                    aria-label={translations.helpcenter}
                >
                    <SupportAgentIcon aria-hidden />
                </button>
                <div className={`quick-menu-section${isQuickMenuVisible ? ' is-open' : ''}`} onClick={toggleQuickMenu}>
                    <button type="button" className="quick-menu-btn" aria-label={translations.quick} aria-expanded={isQuickMenuVisible}>
                        <BoltIcon className="quick-menu-icon" />
                    </button>
                </div>
                <div className={`notification-section${isNotificationVisible ? ' is-open' : ''}`} onClick={toggleNotification}>
                    <button
                        type="button"
                        className="notification-btn"
                        title={translations.notifications}
                        aria-label={translations.notifications}
                        aria-expanded={isNotificationVisible}
                    >
                        <NotificationsNoneIcon className="notification-icon" />
                        {unreadCount > 0 && (
                            <span className="notification-badge-dot">
                                {unreadCount > 99 ? '99+' : unreadCount}
                            </span>
                        )}
                    </button>
                </div>
                <button
                    type="button"
                    className="hori-navbar__fullscreen-btn"
                    onClick={handleFullscreenToggle}
                    title={isFullscreen ? translations.exitfullscreen : translations.fullscreen}
                    aria-label={isFullscreen ? translations.exitfullscreen : translations.fullscreen}
                >
                    {isFullscreen ? (
                        <FullscreenExitIcon aria-hidden />
                    ) : (
                        <FullscreenIcon aria-hidden />
                    )}
                </button>
                <div className="language-dropdown" onClick={toggleLanguageDropdown}>
                    <button type="button">
                        <Flag
                            code={sortedLanguages.find(lang => lang.name === selectedLanguage)?.code}
                            style={{ width: '20px' }}
                            alt={selectedLanguage}
                        />
                        <span className="language-dropdown__name">
                            {sortedLanguages.find(lang => lang.name === selectedLanguage)?.short || selectedLanguage.substring(0, 3)}
                        </span>
                    </button>
                    {isLanguageDropdownVisible && (
                        <div className="language-dropdown-menu">
                            <ul>
                                {sortedLanguages.map((language, index) => (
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
                <div className="profile-section" onClick={toggleDropdown}>
                    <img
                        src={adminProfileImage}
                        alt={translations.Profile}
                        className="profile-photo"
                    />
                </div>
            </div>
            {isQuickMenuVisible && (
                <div className="dropdown-menu quick-dropdown-menu" onClick={(e) => e.stopPropagation()}>
                    <ul className="quick-menu-grid">
                        {quickLinks.map(({ to, label, Icon }) => (
                            <li key={to}>
                                <NavLink
                                    to={to}
                                    className={({ isActive }) => (isActive ? "active" : "")}
                                    onClick={handleQuickLinkSelect}
                                    aria-label={label}
                                >
                                    <span className="quick-menu-icon-wrap">
                                        <Icon className="quick-menu-item-icon" />
                                    </span>
                                    <span className="quick-menu-label">{label}</span>
                                </NavLink>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
            {isNotificationVisible && (
                <div className="dropdown-menu notification-dropdown-menu" onClick={(e) => e.stopPropagation()}>
                    <div className="notification-header">
                        <span className="notification-title">{translations.notifications}</span>
                        {unreadCount > 0 && (
                            <div className="notification-header-right">
                                <span className="notification-badge">
                                    {`${unreadCount} ${translations.new}`}
                                </span>
                            </div>
                        )}
                    </div>
                    <div className="notification-body">
                        {notifications.length === 0 ? (
                            <div className="empty-notification-state">
                                <NotificationsNoneIcon className="empty-notification-icon" />
                                <p className="empty-notification-text">{translations.nonotifications}</p>
                                <p className="empty-notification-subtext">{translations.allcaughtup}</p>
                            </div>
                        ) : (
                            <div className="notification-list">
                                {notifications.map((item) => (
                                    <div
                                        key={item._id}
                                        className={`notification-item ${!item.isRead ? 'unread' : 'read'}`}
                                        onClick={() => handleNotificationClick(item)}
                                    >
                                        <div className="notification-item-icon-wrap">
                                            <NotificationsNoneIcon className="notification-item-icon" />
                                        </div>
                                        <div className="notification-item-content">
                                            <div className="notification-item-title-row">
                                                <span className="notification-item-title">{item.title}</span>
                                                {!item.isRead && <span className="notification-unread-dot" />}
                                            </div>
                                            <p className="notification-item-body">{item.body}</p>
                                            <span className="notification-item-time">
                                                {item.createdAtFormatted || item.createdAt}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                    {notifications.length > 0 && (
                        <div className="notification-footer">
                            <NavLink
                                to="/System/Notification"
                                className="view-all-notifications-btn"
                                onClick={() => setNotificationVisible(false)}
                            >
                                {translations.viewallnotifications}
                            </NavLink>
                        </div>
                    )}
                </div>
            )}
            {isDropdownVisible && (
                <div className="dropdown-menu profile-dropdown-menu" onClick={(e) => e.stopPropagation()}>
                    <ul className="nav-links admintab admintab--hori-dropdown">
                        <li>
                            <NavLink
                                to={homeNavlink}
                                className={({ isActive }) => (isActive ? 'active' : '')}
                                onClick={handleDropdownSelect}
                            >
                                <HomeIcon style={{ color: 'var(--primary-color)', marginRight: '10px' }} />
                                {translations.Home}
                            </NavLink>
                        </li>
                        <li>
                            <NavLink
                                to="/Home/Profile"
                                className={({ isActive }) => (isActive ? 'active' : '')}
                                onClick={handleDropdownSelect}
                            >
                                <PersonIcon style={{ color: 'var(--primary-color)', marginRight: '10px' }} />
                                {translations.Profile}
                            </NavLink>
                        </li>
                        <li>
                            <NavLink
                                to="/Home/ChangePassword"
                                className={({ isActive }) => (isActive ? 'active' : '')}
                                onClick={handleDropdownSelect}
                            >
                                <LockResetIcon style={{ color: 'var(--primary-color)', marginRight: '10px' }} />
                                {translations.ChangePassword}
                            </NavLink>
                        </li>
                        <li>
                            <NavLink
                                to="/Home/LoginActivity"
                                className={({ isActive }) => (isActive ? 'active' : '')}
                                onClick={handleDropdownSelect}
                            >
                                <HistoryIcon style={{ color: 'var(--primary-color)', marginRight: '10px' }} />
                                {translations.LoginActivity}
                            </NavLink>
                        </li>
                        <li className="hori-dropdown-divider" aria-hidden="true">
                            <hr />
                        </li>
                        <li>
                            <NavLink
                                to="/Logout"
                                className={({ isActive }) => (isActive ? 'active' : '')}
                                onClick={handleDropdownSelect}
                            >
                                <LogoutIcon style={{ color: 'var(--primary-color)', marginRight: '10px' }} />
                                {translations.Logout}
                            </NavLink>
                        </li>
                    </ul>
                </div>
            )}
        </nav>
    </>);
};

export default HoriNavbar;