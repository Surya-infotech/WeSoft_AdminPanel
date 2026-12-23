import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import LoadingSpinner from "../Pages/Custom/LoadingSpinner.jsx";

const Plan = lazy(() => import("../Pages/Subscription/Plan"));
const AddPlan = lazy(() => import("../Components/Subscription/Plan/AddPlan"));
const EditPlan = lazy(() => import("../Components/Subscription/Plan/EditPlan"));
const Coupon = lazy(() => import("../Pages/Subscription/Coupon"));
const AddCoupon = lazy(() => import("../Components/Subscription/Coupon/AddCoupon"));
const EditCoupon = lazy(() => import("../Components/Subscription/Coupon/EditCoupon"));
const Addon = lazy(() => import("../Pages/Subscription/Addon"));
const AddAddon = lazy(() => import("../Components/Subscription/Addon/AddAddon"));
const EditAddon = lazy(() => import("../Components/Subscription/Addon/EditAddon"));
const PageNotFound = lazy(() => import("../Pages/Partials/PageNotFound.jsx"));

const SubscriptionRouter = () => (
    <Suspense fallback={<LoadingSpinner />}>
        <Routes>
            <Route path="/Plan" element={<Plan />} />
            <Route path="/AddPlan" element={<AddPlan />} />
            <Route path="/EditPlan/:id" element={<EditPlan />} />
            <Route path="/Coupon" element={<Coupon />} />
            <Route path="/AddCoupon" element={<AddCoupon />} />
            <Route path="/EditCoupon/:id" element={<EditCoupon />} />
            <Route path="/Addon" element={<Addon />} />
            <Route path="/AddAddon" element={<AddAddon />} />
            <Route path="/EditAddon/:id" element={<EditAddon />} />
            <Route path="*" element={<PageNotFound />} />
        </Routes>
    </Suspense>
);

export default SubscriptionRouter;