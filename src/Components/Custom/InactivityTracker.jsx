import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../Middleware/Auth';
import { useLanguage } from '../../Context/LanguageContext';
import useIdleTimer from '../../hooks/useIdleTimer';
import InactivityWarningModal from '../../Pages/Custom/InactivityWarningModal';

/**
 * InactivityTracker
 * Global session idle-timer manager mounted in AppContent.
 * Tracks user activity and presents the 15-minute warning modal and 20-minute auto-logout.
 */
const InactivityTracker = () => {
    const { token, logoutUser } = useAuth();
    const { translations } = useLanguage();
    const navigate = useNavigate();
    const location = useLocation();

    const isAuthPage =
        location.pathname.includes('Signin') ||
        location.pathname === '/' ||
        location.pathname.includes('Logout');

    const isEnabled = Boolean(token) && !isAuthPage;

    const handleLogout = (reason) => {
        logoutUser();
        const message =
            reason === 'inactivity'
                ? translations.sessionexpiredinactivity
                : translations.youhavebeenloggedout;
        navigate(`/Signin?message=${encodeURIComponent(message || '')}`, { replace: true });
    };

    const { isWarningActive, remainingSeconds, stayLoggedIn, logoutNow } = useIdleTimer({
        enabled: isEnabled,
        warningMs: 15 * 60 * 1000, // 15 minutes warning
        logoutMs: 20 * 60 * 1000,  // 20 minutes auto-logout
        onLogout: handleLogout,
    });

    if (!isEnabled) return null;

    return (
        <InactivityWarningModal
            isOpen={isWarningActive}
            remainingSeconds={remainingSeconds}
            totalGraceSeconds={300} // 5 minutes grace period (300 seconds)
            onStayLoggedIn={stayLoggedIn}
            onLogout={logoutNow}
        />
    );
};

export default InactivityTracker;
