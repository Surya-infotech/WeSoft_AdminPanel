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
import "../../../Scss/Users/Employee/getemployee.scss";
import profilePlaceholder from '../../../assets/profile-placeholder.png';

const GetEmployee = ({ searchValue, statusFilter = "all" }) => {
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
    const [employees, setEmployees] = useState([]);

    const debouncedSearch = useDebounce(searchValue, 350);

    // Reset pagination to page 1 whenever search, status filter, or page size changes
    useEffect(() => {
        setCurrentPage(1);
    }, [debouncedSearch, statusFilter, pageSize]);

    const fetchEmployees = useCallback(async () => {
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

            const response = await fetch(`${adminPanelBackendPath}/Users/GetEmployees?${queryParams.toString()}`, {
                method: "GET",
                headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "x-user": "admin" },
            });
            const data = await response.json();
            if (HandleUnauthorized(data, logoutUser, navigate)) return;

            if (data && typeof data.totalRecords === "number") {
                setEmployees(Array.isArray(data.data) ? data.data : []);
                setTotalRecords(data.totalRecords);
                setTotalPages(data.totalPages || 1);
            } else if (Array.isArray(data)) {
                setEmployees(data);
                setTotalRecords(data.length);
                setTotalPages(Math.ceil(data.length / pageSize) || 1);
            } else {
                setEmployees([]);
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
        fetchEmployees();
    }, [fetchEmployees]);

    const renderSortIcon = (column) => {
        if (sortColumn !== column) return <UnfoldMore fontSize="small" />;
        return sortDirection === "asc" ? <ArrowUpward fontSize="small" /> : <ArrowDownward fontSize="small" />;
    };

    const sortEmployees = (column) => {
        const direction = sortColumn === column && sortDirection === "asc" ? "desc" : "asc";
        setSortColumn(column);
        setSortDirection(direction);
        setCurrentPage(1);
    };

    const visibleEmployees = Array.isArray(employees) ? employees : [];

    const handleStatusChange = async (employee) => {
        if (!CheckToken(token, logoutUser, navigate)) return;
        try {
            const updatedStatus = !employee.status;
            const response = await fetch(`${adminPanelBackendPath}/Users/UpdateEmployee_status/${employee._id}`, {
                method: "PUT",
                headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "x-user": "admin" },
                body: JSON.stringify({ status: updatedStatus }),
            });
            const data = await response.json();
            if (HandleUnauthorized(data, logoutUser, navigate)) return;
            if (response.ok) {
                setEmployees(employees.map(e => (e._id === employee._id || e.employeeid === employee.employeeid ? { ...e, status: updatedStatus } : e)));
                setSuccessMessage(`${updatedStatus ? translations.employeestatusactive : translations.employeestatusinactive}`);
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
                <table className="employeetable">
                    <thead>
                        <tr>
                            <th onClick={() => sortEmployees("employeename")}>
                                {translations.Employee} {renderSortIcon("employeename")}
                            </th>
                            <th onClick={() => sortEmployees("email")}>
                                {translations.Email} {renderSortIcon("email")}
                            </th>
                            <th onClick={() => sortEmployees("phone")}>
                                {translations.Phone} {renderSortIcon("phone")}
                            </th>
                            <th onClick={() => sortEmployees("status")}>
                                {translations.status} {renderSortIcon("status")}
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {visibleEmployees.length > 0 ? (
                            visibleEmployees.map((employee) => (
                                <tr key={employee._id}>
                                    <td>
                                        <div className="container">
                                            <img
                                                src={employee.profileurl || employee.profileimage || profilePlaceholder}
                                                alt={`${employee.employeefirstname} ${employee.employeelastname}`}
                                                onError={(e) => {
                                                    e.currentTarget.onerror = null;
                                                    e.currentTarget.src = profilePlaceholder;
                                                }}
                                            />
                                            <span>{employee.employeefirstname} {employee.employeelastname}</span>
                                        </div>
                                    </td>
                                    <td>{employee.email || "—"}</td>
                                    <td>{employee.phone || "—"}</td>
                                    <td>
                                        <CustomSwitch
                                            checked={!!employee.status}
                                            onChange={() => handleStatusChange(employee)}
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

export default GetEmployee;