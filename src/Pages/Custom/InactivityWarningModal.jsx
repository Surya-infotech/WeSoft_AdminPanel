import { useMemo } from 'react';
import TimerIcon from '@mui/icons-material/Timer';
import LockClockIcon from '@mui/icons-material/LockClock';
import { useLanguage } from '../../Context/LanguageContext';
import '../../Scss/Custom/inactivitymodal.scss';

/**
 * Inactivity Warning Modal
 * Appears when the admin has been idle for 15 minutes, displaying a 5-minute countdown.
 * Allows the admin to click 'Stay Logged In' to continue their session or 'Log Out Now'.
 */
const InactivityWarningModal = ({
    isOpen,
    remainingSeconds = 300,
    totalGraceSeconds = 300,
    onStayLoggedIn,
    onLogout,
}) => {
    const { translations, isRtl } = useLanguage();

    const formattedTime = useMemo(() => {
        const minutes = Math.floor(remainingSeconds / 60);
        const seconds = remainingSeconds % 60;
        return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    }, [remainingSeconds]);

    const progressPercentage = useMemo(() => {
        const pct = Math.max(0, Math.min(100, (remainingSeconds / totalGraceSeconds) * 100));
        return pct;
    }, [remainingSeconds, totalGraceSeconds]);

    if (!isOpen) return null;

    return (
        <>
            <div
                className="modal fade show inactivity-modal"
                tabIndex="-1"
                role="dialog"
                aria-modal="true"
                aria-labelledby="inactivity-modal-title"
                dir={isRtl ? 'rtl' : 'ltr'}
            >
                <div className="modal-dialog modal-dialog-centered inactivity-modal-dialog">
                    <div className="modal-content inactivity-modal-content">
                        <div className="inactivity-modal-header">
                            <div className="inactivity-icon-pulse">
                                <LockClockIcon className="inactivity-header-icon" />
                            </div>
                            <h4 id="inactivity-modal-title" className="inactivity-modal-title">
                                {translations.sessiontimeoutwarning}
                            </h4>
                        </div>

                        <div className="inactivity-modal-body text-center">
                            <p className="inactivity-text-primary">
                                {translations.sessioninactivemessage}
                            </p>

                            <div className="inactivity-countdown-card">
                                <TimerIcon className="inactivity-countdown-icon" />
                                <span className="inactivity-countdown-digits">{formattedTime}</span>
                            </div>

                            <div className="inactivity-progress-track">
                                <div
                                    className="inactivity-progress-bar"
                                    style={{ width: `${progressPercentage}%` }}
                                />
                            </div>

                            <p className="inactivity-text-muted">
                                {translations.sessionhelpmessage}
                            </p>
                        </div>

                        <div className="inactivity-modal-footer">
                            <button
                                type="button"
                                className="btn btn-primary inactivity-btn-primary"
                                onClick={onStayLoggedIn}
                            >
                                {translations.stayloggedin}
                            </button>
                            <button
                                type="button"
                                className="btn btn-outline-secondary inactivity-btn-secondary"
                                onClick={onLogout}
                            >
                                {translations.logoutnow}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
            <div className="modal-backdrop fade show inactivity-backdrop"></div>
        </>
    );
};

export default InactivityWarningModal;
