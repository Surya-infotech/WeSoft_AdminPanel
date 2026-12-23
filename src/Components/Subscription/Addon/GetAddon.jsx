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
import "../../../Scss/Subscription/Addon/getaddon.scss";
import CheckToken from '../../../utils/CheckToken';
import HandleUnauthorized from '../../../utils/HandleUnauthorized';
import { useLanguage } from '../../../Context/LanguageContext';
import { formatPlanPrice } from '../../../utils/CurrencyFormatter';
import { getDurationText } from '../../../utils/DurationFormatter';

const GetAddon = ({ searchValue }) => {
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
    const [addons, setAddons] = useState([]);
    const [currency, setCurrency] = useState(null);
    const [selectedAddon, setSelectedAddon] = useState(null);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchValue, pageSize]);

    useEffect(() => {
        if (!CheckToken(token, logoutUser, navigate)) return;

        const fetchAddons = async () => {
            try {
                setLoading(true);
                const response = await fetch(`${adminPanelBackendPath}/Subscription/GetAddons`, {
                    method: "GET",
                    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "x-user": "admin" },
                });
                const data = await response.json();
                if (HandleUnauthorized(data, logoutUser, navigate)) return;

                if (response.ok) {
                    setAddons(data.addons || data);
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

        fetchAddons();
    }, [token, navigate, logoutUser, adminPanelBackendPath, translations]);

    const renderSortIcon = (column) => {
        if (sortColumn !== column) return <UnfoldMore fontSize="small" />;
        return sortDirection === "asc" ? (
            <ArrowUpward fontSize="small" />
        ) : (
            <ArrowDownward fontSize="small" />
        );
    };

    const sortAddons = (column) => {
        const direction = sortColumn === column && sortDirection === "asc" ? "desc" : "asc";
        setSortColumn(column);
        setSortDirection(direction);

        const sortedAddons = [...addons].sort((a, b) => {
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
        setAddons(sortedAddons);
    };

    const getAddonTypeText = (type) => {
        if (type === "limit") return translations.limit;
        if (type === "module") return translations.module;
        return type;
    };

    const filteredAddons = addons.filter((addon) => {
        const q = (searchValue || '').toLowerCase();
        if (!q) return true;
        const scalarMatch = Object.values(addon).some((value) =>
            value != null && typeof value !== 'object' && value.toString().toLowerCase().includes(q)
        );
        if (scalarMatch) return true;
        if (addon.modules && typeof addon.modules === 'object') {
            return Object.entries(addon.modules).some(([k, v]) => Boolean(v) && k.toLowerCase().includes(q));
        }
        return false;
    });

    const totalRecords = filteredAddons.length;
    const totalPages = Math.ceil(totalRecords / pageSize) || 1;
    const visibleAddons = filteredAddons.slice((currentPage - 1) * pageSize, currentPage * pageSize);

    const handleEditClick = (addonid) => {
        navigate(`/Subscription/EditAddon/${addonid}`);
    };

    const handleDeleteClick = (addon) => {
        setSelectedAddon(addon);
        setIsModalOpen(true);
    };

    const handleStatusChange = async (addon) => {
        if (!CheckToken(token, logoutUser, navigate)) return;
        try {
            const updatedStatus = !addon.status;
            const response = await fetch(`${adminPanelBackendPath}/Subscription/UpdateAddon_status/${addon._id}`, {
                method: "PUT",
                headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "x-user": "admin" },
                body: JSON.stringify({ status: updatedStatus }),
            });
            const data = await response.json();
            if (HandleUnauthorized(data, logoutUser, navigate)) return;
            if (response.ok) {
                setAddons(addons.map(a => (
                    (a._id === addon._id || (addon.addonid != null && a.addonid === addon.addonid))
                        ? { ...a, status: updatedStatus }
                        : a
                )));
                setSuccessMessage(`${updatedStatus ? translations.addonstatusactive : translations.addonstatusinactive}`);
            } else {
                setWarningMessage(data.message || translations.servererror);
                setShowWarning(true);
            }
        } catch {
            setWarningMessage(translations.servererror);
            setShowWarning(true);
        }
    };

    const deleteAddon = async (addonid) => {
        if (!CheckToken(token, logoutUser, navigate)) return;
        try {
            const response = await fetch(`${adminPanelBackendPath}/Subscription/DeleteAddon/${addonid}`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${token}`, "x-user": "admin" },
            });
            const result = await response.json();
            if (HandleUnauthorized(result, logoutUser, navigate)) return;
            if (response.ok) {
                setAddons(addons.filter(a => a._id !== addonid));
                setIsModalOpen(false);
                setSuccessMessage(translations.deleteaddonsuccessfull);
            } else {
                const errorMessages = {
                    "Addon not found": translations.addonnotfound,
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
            <TableSkeleton columns={5} rows={7} />
        ) : (
            <div className="tablediv">
                <table className="addontable">
                    <thead>
                        <tr>
                            <th onClick={() => sortAddons("addonname")}>
                                {translations.addonname} {renderSortIcon("addonname")}
                            </th>
                            <th onClick={() => sortAddons("addontype")}>
                                {translations.addontype} {renderSortIcon("addontype")}
                            </th>

                            <th onClick={() => sortAddons("price")}>
                                {translations.price} {renderSortIcon("price")}
                            </th>
                            <th onClick={() => sortAddons("duration")}>
                                {translations.duration} {renderSortIcon("duration")}
                            </th>
                            <th onClick={() => sortAddons("status")}>
                                {translations.status} {renderSortIcon("status")}
                            </th>
                            <th>{translations.action}</th>
                        </tr>
                    </thead>
                    <tbody>
                        {visibleAddons.length > 0 ? (
                            visibleAddons.map((addon) => (
                                <tr key={addon.addonid}>
                                    <td>{addon.addonname}</td>
                                    <td>{getAddonTypeText(addon.addontype)}</td>

                                    <td>{addon.price ? formatPlanPrice(addon.price, currency) : "-"}</td>
                                    <td>{addon.durationvalue} {getDurationText(addon.durationvalue, addon.duration, translations)}</td>
                                    <td>
                                        <CustomSwitch checked={addon.status} onChange={() => handleStatusChange(addon)} />
                                    </td>
                                    <td>
                                        <EditButton onClick={() => handleEditClick(addon._id)} />
                                        <DeleteButton onClick={() => handleDeleteClick(addon)} />
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan="6">{translations.nodatafound}</td>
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
                onDelete={() => deleteAddon(selectedAddon._id)}
                name={selectedAddon?.addonname}
                message={translations.Addon}
                headingname={translations.deleteaddon}
            />
        )}
        {successMessage && (
            <AlertMessage message={successMessage} onClose={handleCloseAlert} />
        )}
    </>);
};

export default GetAddon;