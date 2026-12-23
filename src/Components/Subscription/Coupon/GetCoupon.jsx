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
import "../../../Scss/Subscription/Coupon/getcoupon.scss";
import CheckToken from '../../../utils/CheckToken';
import HandleUnauthorized from '../../../utils/HandleUnauthorized';
import { useLanguage } from '../../../Context/LanguageContext';
import { formatTaxPrice } from '../../../utils/CurrencyFormatter';

const GetCoupon = ({ searchValue }) => {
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
    const [coupons, setCoupons] = useState([]);
    const [currency, setCurrency] = useState(null);
    const [selectedCoupon, setSelectedCoupon] = useState(null);

    useEffect(() => {
        if (!CheckToken(token, logoutUser, navigate)) return;

        const fetchCoupons = async () => {
            try {
                setLoading(true);
                const response = await fetch(`${adminPanelBackendPath}/Subscription/GetCoupons`, {
                    method: "GET",
                    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "x-user": "admin" },
                });
                const data = await response.json();
                if (HandleUnauthorized(data, logoutUser, navigate)) return;

                if (response.ok) {
                    setCoupons(data.coupons || data);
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

        fetchCoupons();
    }, [token, navigate, logoutUser, adminPanelBackendPath, translations]);

    const renderSortIcon = (column) => {
        if (sortColumn !== column) return <UnfoldMore fontSize="small" />;
        return sortDirection === "asc" ? (
            <ArrowUpward fontSize="small" />
        ) : (
            <ArrowDownward fontSize="small" />
        );
    };

    const sortCoupons = (column) => {
        const direction = sortColumn === column && sortDirection === "asc" ? "desc" : "asc";
        setSortColumn(column);
        setSortDirection(direction);

        const sortedCoupons = [...coupons].sort((a, b) => {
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

        setCoupons(sortedCoupons);
    };

    const filteredCoupons = coupons.filter((coupon) =>
        Object.values(coupon).some((value) =>
            value != null && value.toString().toLowerCase().startsWith((searchValue || '').toLowerCase())
        )
    );

    const totalRecords = filteredCoupons.length;
    const totalPages = Math.ceil(totalRecords / pageSize);
    const visibleCoupons = filteredCoupons.slice((currentPage - 1) * pageSize, currentPage * pageSize);

    const handleStatusChange = async (coupon) => {
        if (!CheckToken(token, logoutUser, navigate)) return;
        try {
            const updatedStatus = !coupon.status;
            const response = await fetch(`${adminPanelBackendPath}/Subscription/UpdateCoupon_status/${coupon._id}`, {
                method: "PUT",
                headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "x-user": "admin" },
                body: JSON.stringify({ status: updatedStatus }),
            });
            const data = await response.json();
            if (HandleUnauthorized(data, logoutUser, navigate)) return;
            if (response.ok) {
                setCoupons(coupons.map((c) => (c._id === coupon._id ? { ...c, status: updatedStatus } : c)));
                setSuccessMessage(updatedStatus ? translations.couponstatusactive : translations.couponstatusinactive);
            } else {
                setWarningMessage(data.message || translations.servererror);
                setShowWarning(true);
            }
        } catch {
            setWarningMessage(translations.servererror);
            setShowWarning(true);
        }
    };

    const handleEditClick = (couponId) => {
        navigate(`/Subscription/EditCoupon/${couponId}`);
    };

    const handleDeleteClick = (coupon) => {
        setSelectedCoupon(coupon);
        setIsModalOpen(true);
    };

    const deleteCoupon = async (couponId) => {
        if (!CheckToken(token, logoutUser, navigate)) return;
        try {
            const response = await fetch(`${adminPanelBackendPath}/Subscription/DeleteCoupon/${couponId}`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${token}`, "x-user": "admin" },
            });
            const result = await response.json();
            if (HandleUnauthorized(result, logoutUser, navigate)) return;
            if (response.ok) {
                setCoupons(coupons.filter((c) => c._id !== couponId));
                setIsModalOpen(false);
                setSuccessMessage(translations.deletecouponsuccessfull);
            } else {
                const errorMessages = {
                    "Coupon not found": translations.couponnotfound,
                    "Server error": translations.servererror,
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

    return (
        <>
            {showWarning && <WarningModal message={warningMessage} onClose={handleWarningClose} />}
            {loading ? (
                <TableSkeleton columns={6} rows={7} />
            ) : (
                <div className="tablediv">
                    <table className="coupontable">
                        <thead>
                            <tr>
                                <th onClick={() => sortCoupons("couponname")}>
                                    {translations.couponname} {renderSortIcon("couponname")}
                                </th>
                                <th onClick={() => sortCoupons("couponcode")}>
                                    {translations.couponcode} {renderSortIcon("couponcode")}
                                </th>
                                <th onClick={() => sortCoupons("couponamount")}>
                                    {translations.couponamount} {renderSortIcon("couponamount")}
                                </th>
                                <th onClick={() => sortCoupons("status")}>
                                    {translations.status} {renderSortIcon("status")}
                                </th>
                                <th>{translations.action}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {visibleCoupons.length > 0 ? (
                                visibleCoupons.map((coupon) => (
                                    <tr key={coupon.couponid ?? coupon._id}>
                                        <td>{coupon.couponname}</td>
                                        <td>{coupon.couponcode}</td>
                                        <td>{formatTaxPrice(coupon.couponamount, coupon.coupontype, currency)}</td>
                                        <td>
                                            <CustomSwitch checked={coupon.status} onChange={() => handleStatusChange(coupon)} />
                                        </td>
                                        <td>
                                            <EditButton onClick={() => handleEditClick(coupon._id)} />
                                            <DeleteButton onClick={() => handleDeleteClick(coupon)} />
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="5">{translations.nodatafound}</td>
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
            {isModalOpen && (
                <DeleteModal
                    open={isModalOpen}
                    onClose={() => setIsModalOpen(false)}
                    onDelete={() => deleteCoupon(selectedCoupon._id)}
                    name={selectedCoupon?.couponname}
                    message={translations.Coupon}
                    headingname={translations.deletecoupon}
                />
            )}
            {successMessage && (
                <AlertMessage message={successMessage} onClose={handleCloseAlert} />
            )}
        </>
    );
};

export default GetCoupon;
