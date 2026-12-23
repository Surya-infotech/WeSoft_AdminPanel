import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import LoadingSpinner from "../Pages/Custom/LoadingSpinner.jsx";

const SubscriptionHistory = lazy(() => import("../Pages/Subscription/SubscriptionHistory"));
const AddSubscription = lazy(() => import("../Components/Subscription/SubscriptionHistory/AddSubscription"));
const SubscriptionDetail = lazy(() => import("../Components/Subscription/SubscriptionHistory/SubscriptionDetail"));
const TaxReport = lazy(() => import("../Pages/Subscription/TaxReport"));
const ReferralHistory = lazy(() => import("../Pages/Subscription/ReferralHistory"));
const ReferralDetail = lazy(() => import("../Components/Subscription/ReferralHistory/ReferralDetail"));
const PageNotFound = lazy(() => import("../Pages/Partials/PageNotFound.jsx"));

const ReportsRouter = () => (
    <Suspense fallback={<LoadingSpinner />}>
        <Routes>
            <Route path="/SubscriptionHistory" element={<SubscriptionHistory />} />
            <Route path="/AddSubscription" element={<AddSubscription />} />
            <Route path="/SubscriptionDetail/:id" element={<SubscriptionDetail />} />
            <Route path="/TaxReport" element={<TaxReport />} />
            <Route path="/ReferralHistory" element={<ReferralHistory />} />
            <Route path="/ReferralDetail/:ownerId" element={<ReferralDetail />} />
            <Route path="*" element={<PageNotFound />} />
        </Routes>
    </Suspense>
);

export default ReportsRouter;