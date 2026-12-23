import ArrowDownward from '@mui/icons-material/ArrowDownward';
import ArrowUpward from '@mui/icons-material/ArrowUpward';
import UnfoldMore from '@mui/icons-material/UnfoldMore';
import CustomSwitch from '../../../Pages/Custom/CustomSwitch';
import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from "react-router-dom";
import { useAuth } from '../../../Middleware/Auth';
import AlertMessage from '../../../Pages/Custom/AlertMessage';
import TableSkeleton from '../../../Pages/Custom/TableSkeleton';
import Pagination from '../../../Pages/Custom/Pagination';
import WarningModal from '../../../Pages/Custom/WarningModal';
import CheckToken from '../../../utils/CheckToken';
import HandleUnauthorized from '../../../utils/HandleUnauthorized';
import { useLanguage } from '../../../Context/LanguageContext';
import useDebounce from '../../../hooks/useDebounce';
import "../../../Scss/Users/Customer/getcustomer.scss";
import profilePlaceholder from '../../../assets/profile-placeholder.png';

const GetCustomer = ({ searchValue, statusFilter = "all" }) => {
    const navigate = useNavigate();
    const { logoutUser } = useAuth();
    const { translations } = useLanguage();
    const adminPanelBackendPath = import.meta.env.VITE_BACKEND_URL;
    const tokenname = import.meta.env.VITE_AdminTOKEN_NAME;
    const [loading, setLoading] = useState(true);
    const [warningMessage, setWarningMessage] = useState("");
    const [showWarning, setShowWarning] = useState(false);
    const [successMessage, setSuccessMessage] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [totalRecords, setTotalRecords] = useState(0);
    const [totalPages, setTotalPages] = useState(1);
    const token = localStorage.getItem(tokenname);
    const [sortColumn, setSortColumn] = useState("updatedAt");
    const [sortDirection, setSortDirection] = useState("desc");
    const [customers, setCustomers] = useState([]);

    const debouncedSearch = useDebounce(searchValue, 350);

    // Reset pagination to page 1 whenever search, status filter, or page size changes
    useEffect(() => {
        setCurrentPage(1);
    }, [debouncedSearch, statusFilter, pageSize]);

    const fetchCustomers = useCallback(async () => {
        if (!CheckToken(token, logoutUser, navigate)) return;
        try {
            setLoading(true);
            const queryParams = new URLSearchParams();
            queryParams.set("page", currentPage);
            queryParams.set("limit", pageSize);
            if (sortColumn) queryParams.set("sortBy", sortColumn);
            if (sortDirection) queryParams.set("order", sortDirection);
            if (debouncedSearch?.trim()) queryParams.set("search", debouncedSearch.trim());
            if (statusFilter && statusFilter !== "all") queryParams.set("status", statusFilter);

            const response = await fetch(`${adminPanelBackendPath}/Users/GetCustomers?${queryParams.toString()}`, {
                method: "GET",
                headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "x-user": "admin" },
            });
            const data = await response.json();
            if (HandleUnauthorized(data, logoutUser, navigate)) return;

            if (data && typeof data.totalRecords === "number") {
                setCustomers(Array.isArray(data.data) ? data.data : []);
                setTotalRecords(data.totalRecords);
                setTotalPages(data.totalPages || 1);
            } else if (Array.isArray(data)) {
                setCustomers(data);
                setTotalRecords(data.length);
                setTotalPages(Math.ceil(data.length / pageSize) || 1);
            } else {
                setCustomers([]);
                setTotalRecords(0);
                setTotalPages(1);
            }
        } catch {
            setWarningMessage(translations.servererror);
            setShowWarning(true);
        } finally {
            setLoading(false);
        }
    }, [token, logoutUser, navigate, adminPanelBackendPath, currentPage, pageSize, sortColumn, sortDirection, debouncedSearch, statusFilter, translations]);

    useEffect(() => {
        fetchCustomers();
    }, [fetchCustomers]);

    const renderSortIcon = (column) => {
        if (sortColumn !== column) return <UnfoldMore fontSize="small" />;
        return sortDirection === "asc" ? <ArrowUpward fontSize="small" /> : <ArrowDownward fontSize="small" />;
    };

    const sortCustomers = (column) => {
        const direction = sortColumn === column && sortDirection === "asc" ? "desc" : "asc";
        setSortColumn(column);
        setSortDirection(direction);
        setCurrentPage(1);
    };

    const visibleCustomers = Array.isArray(customers) ? customers : [];

    const handleStatusChange = async (customer) => {
        if (!CheckToken(token, logoutUser, navigate)) return;
        try {
            const updatedStatus = !customer.status;
            const response = await fetch(`${adminPanelBackendPath}/Users/UpdateCustomer_status/${customer._id}`, {
                method: "PUT",
                headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "x-user": "admin" },
                body: JSON.stringify({ status: updatedStatus }),
            });
            const data = await response.json();
            if (HandleUnauthorized(data, logoutUser, navigate)) return;
            if (response.ok) {
                setCustomers(customers.map(c => (c._id === customer._id || c.customerid === customer.customerid ? { ...c, status: updatedStatus } : c)));
                setSuccessMessage(`${updatedStatus ? translations.customerstatusactive : translations.customerstatusinactive}`);
            } else {
                setWarningMessage(data.message || translations.servererror);
                setShowWarning(true);
            }
        } catch {
            setWarningMessage(translations.servererror);
            setShowWarning(true);
        }
    };

    const handleWarningClose = () => setShowWarning(false);
    const handleCloseAlert = () => setSuccessMessage("");

    return (<>
        {showWarning && <WarningModal message={warningMessage} onClose={handleWarningClose} />}
        {loading ? (
            <TableSkeleton columns={4} rows={8} hasAvatar />
        ) : (
            <div className="tablediv">
                <table className="customertable">
                    <thead>
                        <tr>
                            <th onClick={() => sortCustomers("customername")}>
                                {translations.Customer} {renderSortIcon("customername")}
                            </th>
                            <th onClick={() => sortCustomers("email")}>
                                {translations.Email} {renderSortIcon("email")}
                            </th>
                            <th onClick={() => sortCustomers("phone")}>
                                {translations.Phone} {renderSortIcon("phone")}
                            </th>
                            <th onClick={() => sortCustomers("status")}>
                                {translations.status} {renderSortIcon("status")}
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {visibleCustomers.length > 0 ? (
                            visibleCustomers.map((customer) => (
                                <tr key={customer._id}>
                                    <td>
                                        <div className="container">
                                            <img
                                                src={customer.profileurl || customer.profileimage || profilePlaceholder}
                                                alt={`${customer.customerfirstname} ${customer.customerlastname}`}
                                                onError={(e) => {
                                                    e.currentTarget.onerror = null;
                                                    e.currentTarget.src = profilePlaceholder;
                                                }}
                                            />
                                            <span>{customer.customerfirstname} {customer.customerlastname}</span>
                                        </div>
                                    </td>
                                    <td>{customer.email || "—"}</td>
                                    <td>{customer.phone || "—"}</td>
                                    <td>
                                        <CustomSwitch
                                            checked={!!customer.status}
                                            onChange={() => handleStatusChange(customer)}
                                        />
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan="4">{translations.nodatafound}</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        )}
        <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={(page) => setCurrentPage(page)}
            pageSizeOptions={[10, 15, 20, 50]}
            selectedPageSize={pageSize}
            onPageSizeChange={(size) => setPageSize(size)}
            totalRecords={totalRecords}
        />

        {successMessage && <AlertMessage message={successMessage} onClose={handleCloseAlert} />}
    </>);
};

export default GetCustomer;