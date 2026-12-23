import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import LoadingSpinner from "../Pages/Custom/LoadingSpinner.jsx";

const Owner = lazy(() => import("../Pages/Users/Owner"));
const Employee = lazy(() => import("../Pages/Users/Employee"));
const Customer = lazy(() => import("../Pages/Users/Customer"));
const PageNotFound = lazy(() => import("../Pages/Partials/PageNotFound.jsx"));

const UserRouter = () => (
    <Suspense fallback={<LoadingSpinner />}>
        <Routes>
            <Route path="/Owner" element={<Owner />} />
            <Route path="/Employee" element={<Employee />} />
            <Route path="/Customer" element={<Customer />} />
            <Route path="*" element={<PageNotFound />} />
        </Routes>
    </Suspense>
);

export default UserRouter;