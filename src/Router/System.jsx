import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import LoadingSpinner from "../Pages/Custom/LoadingSpinner.jsx";

const Setting = lazy(() => import("../Pages/System/Setting"));
const AddFiscalYear = lazy(() => import("../Components/System/Setting/AddFiscalYear"));
const EditFiscalYear = lazy(() => import("../Components/System/Setting/EditFiscalYear"));
const AddCurrency = lazy(() => import("../Components/System/Setting/AddCurrency"));
const EditCurrency = lazy(() => import("../Components/System/Setting/EditCurrency"));
const AddTax = lazy(() => import("../Components/System/Setting/AddTax"));
const EditTax = lazy(() => import("../Components/System/Setting/EditTax"));
const ContactUs = lazy(() => import("../Pages/System/ContactUs"));
const Subscribers = lazy(() => import("../Pages/System/Subscribers"));
const HelpCenter = lazy(() => import("../Pages/System/HelpCenter"));
const HelpCenterDetail = lazy(() => import("../Components/System/HelpCenter/HelpCenterDetail"));
const Notification = lazy(() => import("../Pages/System/Notification"));
const AuditLogs = lazy(() => import("../Pages/System/AuditLogs"));
const PageNotFound = lazy(() => import("../Pages/Partials/PageNotFound.jsx"));

const SystemRouter = () => (
    <Suspense fallback={<LoadingSpinner />}>
        <Routes>
            <Route path="/Setting" element={<Setting />} />
            <Route path="/Setting/AddFiscalYear" element={<AddFiscalYear />} />
            <Route path="/Setting/EditFiscalYear/:id" element={<EditFiscalYear />} />
            <Route path="/Setting/AddCurrency" element={<AddCurrency />} />
            <Route path="/Setting/EditCurrency/:id" element={<EditCurrency />} />
            <Route path="/Setting/AddTax" element={<AddTax />} />
            <Route path="/Setting/EditTax/:id" element={<EditTax />} />
            <Route path="/ContactUs" element={<ContactUs />} />
            <Route path="/Subscribers" element={<Subscribers />} />
            <Route path="/HelpCenter" element={<HelpCenter />} />
            <Route path="/HelpCenterDetail/:id" element={<HelpCenterDetail />} />
            <Route path="/Notification" element={<Notification />} />
            <Route path="/AuditLogs" element={<AuditLogs />} />
            <Route path="*" element={<PageNotFound />} />
        </Routes>
    </Suspense>
);

export default SystemRouter;