import { useEffect, useState, useCallback, useRef } from "react";

// Default thresholds: 15 minutes warning, 20 minutes total logout (5 minutes grace period)
const DEFAULT_WARNING_MS = 15 * 60 * 1000; // 15 minutes = 900,000 ms
const DEFAULT_LOGOUT_MS = 20 * 60 * 1000;  // 20 minutes = 1,200,000 ms
const STORAGE_KEY = "savoryops_last_activity";

/**
 * Custom hook to track user activity and trigger warning / auto-logout on inactivity.
 *
 * @param {Object} options
 * @param {boolean} options.enabled - Whether idle tracking is active (typically when authenticated)
 * @param {number} [options.warningMs] - Inactivity duration before showing warning (default 15m)
 * @param {number} [options.logoutMs] - Inactivity duration before auto-logout (default 20m)
 * @param {Function} [options.onLogout] - Callback triggered when auto-logout occurs
 * @returns {Object} { isWarningActive, remainingSeconds, stayLoggedIn, logoutNow }
 */
export const useIdleTimer = ({
    enabled = true,
    warningMs = DEFAULT_WARNING_MS,
    logoutMs = DEFAULT_LOGOUT_MS,
    onLogout
} = {}) => {
    const [isWarningActive, setIsWarningActive] = useState(false);
    const [remainingSeconds, setRemainingSeconds] = useState(Math.round((logoutMs - warningMs) / 1000));
    const lastActivityRef = useRef(Date.now());
    const onLogoutRef = useRef(onLogout);
    onLogoutRef.current = onLogout;

    // Record activity (throttled to at most once per second)
    const updateActivity = useCallback(() => {
        const now = Date.now();
        if (now - lastActivityRef.current > 1000) {
            lastActivityRef.current = now;
            try {
                localStorage.setItem(STORAGE_KEY, String(now));
            } catch {
                /* ignore */
            }
        }
    }, []);

    // Action: User manually clicks 'Stay Logged In'
    const stayLoggedIn = useCallback(() => {
        const now = Date.now();
        lastActivityRef.current = now;
        try {
            localStorage.setItem(STORAGE_KEY, String(now));
        } catch {
            /* ignore */
        }
        setIsWarningActive(false);
        setRemainingSeconds(Math.round((logoutMs - warningMs) / 1000));
    }, [logoutMs, warningMs]);

    // Action: User clicks 'Log Out Now'
    const logoutNow = useCallback(() => {
        setIsWarningActive(false);
        if (typeof onLogoutRef.current === "function") {
            onLogoutRef.current("manual");
        }
    }, []);

    useEffect(() => {
        if (!enabled) {
            setIsWarningActive(false);
            return;
        }

        // Initialize last activity timestamp
        const stored = localStorage.getItem(STORAGE_KEY);
        const initialTime = stored ? parseInt(stored, 10) : Date.now();
        lastActivityRef.current = Number.isNaN(initialTime) ? Date.now() : initialTime;
        localStorage.setItem(STORAGE_KEY, String(lastActivityRef.current));

        const events = ["mousedown", "mousemove", "keydown", "scroll", "touchstart", "click"];

        const handleUserAction = () => {
            // Only update activity if the warning dialog is not currently displayed
            if (!isWarningActive) {
                updateActivity();
            }
        };

        events.forEach((event) => {
            window.addEventListener(event, handleUserAction, { passive: true });
        });

        // Multi-tab sync: listen for storage changes triggered by actions in other tabs
        const handleStorageChange = (e) => {
            if (e.key === STORAGE_KEY && e.newValue) {
                const remoteTime = parseInt(e.newValue, 10);
                if (!Number.isNaN(remoteTime) && remoteTime > lastActivityRef.current) {
                    lastActivityRef.current = remoteTime;
                    setIsWarningActive(false);
                    setRemainingSeconds(Math.round((logoutMs - warningMs) / 1000));
                }
            }
        };
        window.addEventListener("storage", handleStorageChange);

        // Check activity status every second
        const intervalId = setInterval(() => {
            const now = Date.now();
            const storedTime = parseInt(localStorage.getItem(STORAGE_KEY) || "0", 10);
            const effectiveLastActivity = Math.max(lastActivityRef.current, Number.isNaN(storedTime) ? 0 : storedTime);
            const elapsed = now - effectiveLastActivity;

            if (elapsed >= logoutMs) {
                setIsWarningActive(false);
                if (typeof onLogoutRef.current === "function") {
                    onLogoutRef.current("inactivity");
                }
            } else if (elapsed >= warningMs) {
                setIsWarningActive(true);
                const secondsLeft = Math.max(0, Math.ceil((logoutMs - elapsed) / 1000));
                setRemainingSeconds(secondsLeft);
            } else {
                if (isWarningActive) {
                    setIsWarningActive(false);
                }
            }
        }, 1000);

        return () => {
            events.forEach((event) => {
                window.removeEventListener(event, handleUserAction);
            });
            window.removeEventListener("storage", handleStorageChange);
            clearInterval(intervalId);
        };
    }, [enabled, isWarningActive, logoutMs, warningMs, updateActivity]);

    return {
        isWarningActive,
        remainingSeconds,
        stayLoggedIn,
        logoutNow,
    };
};

export default useIdleTimer;
