import ArrowDownward from '@mui/icons-material/ArrowDownward';
import ArrowUpward from '@mui/icons-material/ArrowUpward';
import UnfoldMore from '@mui/icons-material/UnfoldMore';
import EditButton from '../../../Pages/Custom/EditButton';
import DeleteButton from '../../../Pages/Custom/DeleteButton';
import CustomSwitch from '../../../Pages/Custom/CustomSwitch';
import { useEffect, useState } from 'react';
import { useNavigate } from "react-router-dom";
import { useAuth } from '../../../Middleware/Auth';
import AlertMessage from '../../../Pages/Custom/AlertMessage';
import DeleteModal from '../../../Pages/Custom/DeleteModal';
import TableSkeleton from '../../../Pages/Custom/TableSkeleton';
import Pagination from '../../../Pages/Custom/Pagination';
import WarningModal from '../../../Pages/Custom/WarningModal';
import "../../../Scss/Subscription/Plan/getplan.scss";
import CheckToken from '../../../utils/CheckToken';
import HandleUnauthorized from '../../../utils/HandleUnauthorized';
import { useLanguage } from '../../../Context/LanguageContext';
import { formatPlanPrice } from '../../../utils/CurrencyFormatter';
import { getDurationText } from '../../../utils/DurationFormatter';

const GetPlan = ({ searchValue }) => {
    const navigate = useNavigate();
    const { logoutUser } = useAuth();
    const { translations } = useLanguage();
    const adminPanelBackendPath = import.meta.env.VITE_BACKEND_URL;
    const tokenname = import.meta.env.VITE_AdminTOKEN_NAME;
    const [loading, setLoading] = useState(true);
    const [warningMessage, setWarningMessage] = useState("");
    const [showWarning, setShowWarning] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [successMessage, setSuccessMessage] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const token = localStorage.getItem(tokenname);
    const [sortColumn, setSortColumn] = useState("updatedAt");
    const [sortDirection, setSortDirection] = useState("desc");
    const [plans, setPlans] = useState([]);
    const [currency, setCurrency] = useState(null);
    const [selectedPlan, setSelectedPlan] = useState(null);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchValue, pageSize]);

    useEffect(() => {
        if (!CheckToken(token, logoutUser, navigate)) return;

        const fetchPlans = async () => {
            try {
                setLoading(true);
                const response = await fetch(`${adminPanelBackendPath}/Subscription/GetPlans`, {
                    method: "GET",
                    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "x-user": "admin" },
                });
                const data = await response.json();
                if (HandleUnauthorized(data, logoutUser, navigate)) return;

                if (response.ok) {
                    setPlans(data.plans || data);
                    setCurrency(data.currency || null);
                } else {
                    setWarningMessage(translations.servererror);
                    setShowWarning(true);
                }
            } catch {
                setWarningMessage(translations.servererror);
                setShowWarning(true);
            } finally {
                setLoading(false);
            }
        };

        fetchPlans();
    }, [token, navigate, logoutUser, adminPanelBackendPath, translations]);

    const renderSortIcon = (column) => {
        if (sortColumn !== column) return <UnfoldMore fontSize="small" />;
        return sortDirection === "asc" ? (
            <ArrowUpward fontSize="small" />
        ) : (
            <ArrowDownward fontSize="small" />
        );
    };

    const sortPlans = (column) => {
        const direction = sortColumn === column && sortDirection === "asc" ? "desc" : "asc";
        setSortColumn(column);
        setSortDirection(direction);

        const sortedPlans = [...plans].sort((a, b) => {
            let valA = a[column];
            let valB = b[column];

            if (column === "status") {
                valA = a[column] ? 1 : 0;
                valB = b[column] ? 1 : 0;
            }

            if (valA < valB) return direction === "asc" ? -1 : 1;
            if (valA > valB) return direction === "asc" ? 1 : -1;
            return 0;
        });

        setPlans(sortedPlans);
    };

    const getPlanTypeText = (type) => {
        const typeMap = {
            "paid": translations.Paid,
            "free": translations.Free,
            "limited": translations.Limited
        };
        return typeMap[type] || type;
    };

    const filteredPlans = plans.filter((plan) => {
        const q = (searchValue || '').toLowerCase();
        if (!q) return true;
        const scalarMatch = Object.values(plan).some((value) =>
            value != null && typeof value !== 'object' && value.toString().toLowerCase().includes(q)
        );
        if (scalarMatch) return true;
        if (plan.modules && typeof plan.modules === 'object') {
            return Object.entries(plan.modules).some(([k, v]) => Boolean(v) && k.toLowerCase().includes(q));
        }
        return false;
    });

    const totalRecords = filteredPlans.length;
    const totalPages = Math.ceil(totalRecords / pageSize) || 1;
    const visiblePlans = filteredPlans.slice((currentPage - 1) * pageSize, currentPage * pageSize);

    const handleEditClick = (planid) => {
        navigate(`/Subscription/EditPlan/${planid}`);
    };

    const handleDeleteClick = (plan) => {
        setSelectedPlan(plan);
        setIsModalOpen(true);
    };

    const handleStatusChange = async (plan) => {
        if (!CheckToken(token, logoutUser, navigate)) return;
        try {
            const updatedStatus = !plan.status;
            const response = await fetch(`${adminPanelBackendPath}/Subscription/UpdatePlan_status/${plan._id}`, {
                method: "PUT",
                headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "x-user": "admin" },
                body: JSON.stringify({ status: updatedStatus }),
            });
            const data = await response.json();
            if (HandleUnauthorized(data, logoutUser, navigate)) return;
            if (response.ok) {
                setPlans(plans.map(p => (
                    (p._id === plan._id || (plan.planid != null && p.planid === plan.planid))
                        ? { ...p, status: updatedStatus }
                        : p
                )));
                setSuccessMessage(updatedStatus ? translations.planstatusactive : translations.planstatusinactive);
            } else {
                setWarningMessage(data.message || translations.servererror);
                setShowWarning(true);
            }
        } catch {
            setWarningMessage(translations.servererror);
            setShowWarning(true);
        }
    };

    const deletePlan = async (planid) => {
        if (!CheckToken(token, logoutUser, navigate)) return;
        try {
            const response = await fetch(`${adminPanelBackendPath}/Subscription/DeletePlan/${planid}`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${token}`, "x-user": "admin" },
            });
            const result = await response.json();
            if (HandleUnauthorized(result, logoutUser, navigate)) return;
            if (response.ok) {
                setPlans(plans.filter(p => p._id !== planid));
                setIsModalOpen(false);
                setSuccessMessage(translations.deleteplansuccessfull);
            } else {
                const errorMessages = {
                    "Plan not found": translations.plannotfound,
                    "Server error": translations.servererror
                };
                setWarningMessage(errorMessages[result.message] || translations.servererror);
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
            <TableSkeleton columns={6} rows={6} />
        ) : (
            <div className="tablediv">
                <table className="plantable">
                    <thead>
                        <tr>
                            <th onClick={() => sortPlans("planname")}>
                                {translations.planname} {renderSortIcon("planname")}
                            </th>
                            <th onClick={() => sortPlans("plantype")}>
                                {translations.plantype} {renderSortIcon("plantype")}
                            </th>
                            <th onClick={() => sortPlans("price")}>
                                {translations.price} {renderSortIcon("price")}
                            </th>
                            <th onClick={() => sortPlans("duration")}>
                                {translations.duration} {renderSortIcon("duration")}
                            </th>
                            <th onClick={() => sortPlans("sortorder")}>
                                {translations.sortorder} {renderSortIcon("sortorder")}
                            </th>
                            <th onClick={() => sortPlans("status")}>
                                {translations.status} {renderSortIcon("status")}
                            </th>
                            <th>{translations.action}</th>
                        </tr>
                    </thead>
                    <tbody>
                        {visiblePlans.length > 0 ? (
                            visiblePlans.map((plan) => (
                                <tr key={plan.planid}>
                                    <td>{plan.planname}</td>
                                    <td>{getPlanTypeText(plan.plantype)}</td>
                                    <td>{plan.plantype === "paid" ? (plan.price ? formatPlanPrice(plan.price, currency) : "-") : "-"}</td>
                                    <td>{plan.durationvalue} {getDurationText(plan.durationvalue, plan.duration, translations)}</td>
                                    <td>{plan.sortorder || "-"}</td>
                                    <td>
                                        <CustomSwitch checked={plan.status} onChange={() => handleStatusChange(plan)} />
                                    </td>
                                    <td>
                                        <EditButton onClick={() => handleEditClick(plan._id)} />
                                        <DeleteButton onClick={() => handleDeleteClick(plan)} />
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan="7">{translations.nodatafound}</td>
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
            onPageSizeChange={(size) => {
                setPageSize(size);
                setCurrentPage(1);
            }}
            totalRecords={totalRecords}
        />
        {isModalOpen && (
            <DeleteModal
                open={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onDelete={() => deletePlan(selectedPlan._id)}
                name={selectedPlan?.planname}
                message={translations.Plan}
                headingname={translations.deleteplan}
            />
        )}
        {successMessage && (
            <AlertMessage message={successMessage} onClose={handleCloseAlert} />
        )}
    </>);
};

export default GetPlan;