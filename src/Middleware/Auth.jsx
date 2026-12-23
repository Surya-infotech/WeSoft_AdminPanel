import { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
    AUTH_SESSION_CLEARED_EVENT,
    AUTH_SESSION_SYNCED_EVENT,
    requestAuthSessionSync,
} from "../utils/secureTokenStorage";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const tokenname = import.meta.env.VITE_AdminTOKEN_NAME || "savoryopsadmin_token";

    const [token, setToken] = useState(() => localStorage.getItem(tokenname));
    const [isAuthReady, setIsAuthReady] = useState(() => Boolean(localStorage.getItem(tokenname)));

    const storetoken = useCallback((serverToken) => {
        const value = serverToken || "cookie_session";
        localStorage.setItem(tokenname, value);
        localStorage.setItem("savoryops_last_activity", String(Date.now()));
        setToken(value);
        setIsAuthReady(true);
    }, [tokenname]);

    const logoutUser = useCallback((options = {}) => {
        const { localOnly = false } = options;
        setToken("");
        localStorage.removeItem(tokenname);
        localStorage.removeItem("savoryops_last_activity");
        if (localOnly) return;

        const backendPath = import.meta.env.VITE_BACKEND_URL;
        if (backendPath) {
            try {
                fetch(`${backendPath}/General/admin/Logout`, {
                    method: "POST",
                    credentials: "include",
                    headers: { "Content-Type": "application/json", "x-user": "admin" }
                }).catch(() => { });
            } catch {
                /* ignore */
            }
        }
    }, [tokenname]);

    useEffect(() => {
        const handleSessionSynced = () => {
            const nextToken = localStorage.getItem(tokenname);
            if (nextToken) {
                setToken(nextToken);
                setIsAuthReady(true);
            }
        };

        const handleSessionCleared = () => {
            setToken("");
            setIsAuthReady(true);
        };

        window.addEventListener(AUTH_SESSION_SYNCED_EVENT, handleSessionSynced);
        window.addEventListener(AUTH_SESSION_CLEARED_EVENT, handleSessionCleared);

        const existingToken = localStorage.getItem(tokenname);
        if (existingToken) {
            setToken(existingToken);
            setIsAuthReady(true);
            return () => {
                window.removeEventListener(AUTH_SESSION_SYNCED_EVENT, handleSessionSynced);
                window.removeEventListener(AUTH_SESSION_CLEARED_EVENT, handleSessionCleared);
            };
        }

        let cancelled = false;
        requestAuthSessionSync();

        (async () => {
            // Give open sibling tabs a brief window to reply over BroadcastChannel before checking the HttpOnly cookie
            await new Promise((resolve) => setTimeout(resolve, 120));
            if (cancelled) return;

            const syncedToken = localStorage.getItem(tokenname);
            if (syncedToken) {
                setToken(syncedToken);
                setIsAuthReady(true);
                return;
            }

            const backendPath = import.meta.env.VITE_BACKEND_URL;
            if (!backendPath) {
                setIsAuthReady(true);
                return;
            }

            try {
                const res = await fetch(`${backendPath}/General/admin/verify-token`, {
                    method: "GET",
                    credentials: "include",
                    headers: { "Content-Type": "application/json", "x-user": "admin" },
                });
                if (!cancelled && res.ok && !localStorage.getItem(tokenname)) {
                    storetoken("cookie_session");
                }
            } catch {
                /* keep unauthenticated until login */
            } finally {
                if (!cancelled) {
                    setIsAuthReady(true);
                }
            }
        })();

        return () => {
            cancelled = true;
            window.removeEventListener(AUTH_SESSION_SYNCED_EVENT, handleSessionSynced);
            window.removeEventListener(AUTH_SESSION_CLEARED_EVENT, handleSessionCleared);
        };
    }, [tokenname, storetoken]);

    return (
        <AuthContext.Provider value={{ token, isAuthReady, storetoken, logoutUser }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const authContextValue = useContext(AuthContext);
    if (!authContextValue) {
        throw new Error("useAuth used outside of the Provider");
    }
    return authContextValue;
};