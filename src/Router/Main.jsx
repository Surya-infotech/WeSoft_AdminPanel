import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import LoadingSpinner from "../Pages/Custom/LoadingSpinner.jsx";
import DashboardSkeleton from "../Pages/Custom/DashboardSkeleton.jsx";

const Dashboard = lazy(() => import("../Pages/Home/Dashboard"));
const Profile = lazy(() => import("../Pages/General/Profile"));
const ChangePassword = lazy(() => import("../Pages/General/ChangePassword"));
const LoginActivity = lazy(() => import("../Pages/General/LoginActivity"));
const Business = lazy(() => import("../Pages/Main/Business"));
const BusinessDetail = lazy(() => import("../Pages/Main/BusinessDetail"));
const Branch = lazy(() => import("../Pages/Main/Branch"));
const PageNotFound = lazy(() => import("../Pages/Partials/PageNotFound.jsx"));

const MainRouter = () => (
    <Suspense fallback={<LoadingSpinner />}>
        <Routes>
            <Route
                path="/Dashboard"
                element={
                    <Suspense fallback={<DashboardSkeleton />}>
                        <Dashboard />
                    </Suspense>
                }
            />
            <Route path="/Profile" element={<Profile />} />
            <Route path="/ChangePassword" element={<ChangePassword />} />
            <Route path="/LoginActivity" element={<LoginActivity />} />
            <Route path="/Business" element={<Business />} />
            <Route path="/BusinessDetail/:id" element={<BusinessDetail />} />
            <Route path="/Branches" element={<Branch />} />
            <Route path="*" element={<PageNotFound />} />
        </Routes>
    </Suspense>
);

export default MainRouter;