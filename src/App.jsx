import { useEffect, useState, lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { CssBaseline, ThemeProvider, LinearProgress } from "@mui/material";
import { muiTheme } from "./theme/muiTheme.js";
import "bootstrap/dist/css/bootstrap.min.css";
import './App.scss';
import AdminFooter from "./Pages/Partials/AdminFooter.jsx";
import AdminNavbar from "./Pages/Partials/AdminNavbar.jsx";
import HoriNavbar from "./Pages/Partials/HoriNavbar.jsx";
import LoadingSpinner from "./Pages/Custom/LoadingSpinner.jsx";
import ErrorBoundary from "./Pages/Custom/ErrorBoundary.jsx";
import { LanguageProvider } from './Context/LanguageContext.jsx';
import { FiscalYearProvider } from './Context/FiscalYearContext.jsx';
import { useAuth } from "./Middleware/Auth.jsx";
import { requestAdminNotificationPermission, setupForegroundNotificationListener } from "./utils/firebase.js";
import InactivityTracker from "./Components/Custom/InactivityTracker.jsx";

// Lazy-loaded route components
const AdminLogin = lazy(() => import("./Pages/General/Signin.jsx"));
const Logout = lazy(() => import("./Pages/General/Logout.jsx"));
const MainRouter = lazy(() => import("./Router/Main.jsx"));
const UserRouter = lazy(() => import("./Router/User.jsx"));
const SubscriptionRouter = lazy(() => import("./Router/Subscription.jsx"));
const ReportsRouter = lazy(() => import("./Router/Reports.jsx"));
const SystemRouter = lazy(() => import("./Router/System.jsx"));
const PageNotFound = lazy(() => import("./Pages/Partials/PageNotFound.jsx"));

const GlobalLoadingBar = () => {
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let activeRequests = 0;
    const originalFetch = window.fetch;

    window.fetch = async (...args) => {
      activeRequests++;
      setLoading(true);
      try {
        return await originalFetch(...args);
      } finally {
        activeRequests = Math.max(0, activeRequests - 1);
        if (activeRequests === 0) {
          setLoading(false);
        }
      }
    };

    return () => {
      window.fetch = originalFetch;
    };
  }, []);

  if (!loading) return null;

  return (
    <LinearProgress
      sx={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        height: "4px",
        zIndex: 9999,
        backgroundColor: "color-mix(in srgb, var(--primary-color) 20%, transparent)",
        "& .MuiLinearProgress-bar": {
          backgroundColor: "var(--primary-color)",
        },
      }}
    />
  );
};

const AppContent = () => {
  const location = useLocation();
  const { token, isAuthReady } = useAuth();

  const isLoginPage = location.pathname.includes("Signin")
    || location.pathname === "/";

  // Request FCM notification permission for Super Admin when logged in
  useEffect(() => {
    if (!isLoginPage && token) {
      requestAdminNotificationPermission(token);
      setupForegroundNotificationListener();
    }
  }, [isLoginPage, token]);

  if (!isLoginPage && !isAuthReady) {
    return <LoadingSpinner />;
  }

  return (
    <>
      {!isLoginPage && <AdminNavbar />}
      {!isLoginPage && <HoriNavbar />}
      <InactivityTracker />
      <Suspense fallback={<LoadingSpinner />}>
        <Routes>
          <Route path="/" element={<AdminLogin />} />
          <Route path="/Logout" element={<Logout />} />
          <Route path="/Signin" element={<AdminLogin />} />
          <Route path="/Users/*" element={<UserRouter />} />
          <Route path={`/Home/*`} element={<MainRouter />} />
          <Route path={`/Subscription/*`} element={<SubscriptionRouter />} />
          <Route path={`/Reports/*`} element={<ReportsRouter />} />
          <Route path={`/System/*`} element={<SystemRouter />} />
          <Route path="*" element={<PageNotFound />} />
        </Routes>
      </Suspense>
      {!isLoginPage && <AdminFooter />}
    </>
  );
}

const App = () => {
  useEffect(() => {
    // Prevent mouse-wheel scrolling from incrementing/decrementing focused number inputs across all pages.
    const handleNumberInputWheel = (event) => {
      const target = event.target;
      const numberInput =
        target instanceof HTMLElement ? target.closest('input[type="number"]') : null;
      if (numberInput && document.activeElement === numberInput) {
        numberInput.blur();
      }
    };

    document.addEventListener("wheel", handleNumberInputWheel, {
      passive: true,
      capture: true,
    });

    return () => {
      document.removeEventListener("wheel", handleNumberInputWheel, {
        capture: true,
      });
    };
  }, []);

  return (
    <ErrorBoundary>
      <ThemeProvider theme={muiTheme}>
        <CssBaseline />
        <GlobalLoadingBar />
        <LanguageProvider>
          <FiscalYearProvider>
            <BrowserRouter>
              <AppContent />
            </BrowserRouter>
          </FiscalYearProvider>
        </LanguageProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;