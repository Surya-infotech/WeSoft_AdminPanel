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
import "../../../Scss/System/Setting/getcurrency.scss";
import CheckToken from '../../../utils/CheckToken';
import HandleUnauthorized from '../../../utils/HandleUnauthorized';
import { useLanguage } from '../../../Context/LanguageContext';

const GetCurrency = ({ searchValue }) => {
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
    const [currencies, setCurrencies] = useState([]);
    const [selectedCurrency, setSelectedCurrency] = useState(null);

    useEffect(() => {
        if (!CheckToken(token, logoutUser, navigate)) return;

        const fetchCurrencies = async () => {
            try {
                setLoading(true);
                const response = await fetch(`${adminPanelBackendPath}/System/GetCurrencies`, {
                    method: "GET",
                    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "x-user": "admin" },
                });
                const data = await response.json();
                if (HandleUnauthorized(data, logoutUser, navigate)) return;

                if (response.ok) {
                    setCurrencies(data);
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

        fetchCurrencies();
    }, [token, navigate, logoutUser, adminPanelBackendPath, translations]);

    const renderSortIcon = (column) => {
        if (sortColumn !== column) return <UnfoldMore fontSize="small" />;
        return sortDirection === "asc" ? (
            <ArrowUpward fontSize="small" />
        ) : (
            <ArrowDownward fontSize="small" />
        );
    };

    const sortCurrencies = (column) => {
        const direction = sortColumn === column && sortDirection === "asc" ? "desc" : "asc";
        setSortColumn(column);
        setSortDirection(direction);

        const sortedCurrencies = [...currencies].sort((a, b) => {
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

        setCurrencies(sortedCurrencies);
    };

    const filteredCurrencies = currencies.filter((currency) =>
        Object.values(currency).some((value) =>
            value.toString().toLowerCase().startsWith(searchValue.toLowerCase())
        )
    );

    const totalRecords = filteredCurrencies.length;
    const totalPages = Math.ceil(totalRecords / pageSize);
    const visibleCurrencies = filteredCurrencies.slice((currentPage - 1) * pageSize, currentPage * pageSize);

    const handleStatusChange = async (currency) => {
        if (!CheckToken(token, logoutUser, navigate)) return;
        try {
            const updatedStatus = !currency.status;
            const response = await fetch(`${adminPanelBackendPath}/System/UpdateCurrency_status/${currency._id}`, {
                method: "PUT",
                headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "x-user": "admin" },
                body: JSON.stringify({ status: updatedStatus }),
            });

            const data = await response.json();
            if (HandleUnauthorized(data, logoutUser, navigate)) return;
            if (data) {
                setCurrencies(currencies.map(c => c.currencyid === currency.currencyid ? { ...c, status: updatedStatus } : c));
                setSuccessMessage(` ${updatedStatus ? translations.currencystatusactive : translations.currencystatusinactive}`);
            } else {
                const errorMessages = {
                    "Currency not found": translations.currencynotfound,
                    "Server error": translations.servererror
                };
                setWarningMessage(errorMessages[data.message] || translations.servererror);
                setShowWarning(true);
            }
        } catch {
            setWarningMessage(translations.servererror);
            setShowWarning(true);
        }
    };

    const handleEditClick = (id) => navigate(`/System/Setting/EditCurrency/${id}`);

    const handleDeleteClick = (currency) => {
        setIsModalOpen(true);
        setSelectedCurrency(currency);
    };

    const deleteCurrency = async (currencyid) => {
        if (!CheckToken(token, logoutUser, navigate)) return;
        try {
            const response = await fetch(`${adminPanelBackendPath}/System/DeleteCurrency/${currencyid}`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${token}`, "x-user": "admin" },
            });
            const result = await response.json();
            if (HandleUnauthorized(result, logoutUser, navigate)) return;
            if (response.ok) {
                setCurrencies(currencies.filter(c => c.currencyid !== currencyid));
                setIsModalOpen(false);
                setSuccessMessage(translations.deletecurrencysuccessfull);
            } else {
                const errorMessages = {
                    "Currency not found": translations.currencynotfound,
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

    const getCurrencyPositionText = (position) => {
        const positionMap = {
            "left": translations.Left,
            "right": translations.Right,
            "left-space": translations["Left with space"],
            "right-space": translations["Right with space"]
        };
        return positionMap[position] || position;
    };

    const handleWarningClose = () => setShowWarning(false);
    const handleCloseAlert = () => setSuccessMessage("");

    return (<>
        {showWarning && <WarningModal message={warningMessage} onClose={handleWarningClose} />}
        <div className="tablediv">
            {loading ? <TableSkeleton columns={6} rows={7} /> : (
                <table className="currencytable">
                    <thead>
                        <tr>
                            <th onClick={() => sortCurrencies("countryname")}>
                                {translations.CountryName} {renderSortIcon("countryname")}
                            </th>
                            <th onClick={() => sortCurrencies("currency")}>
                                {translations.currencyname} {renderSortIcon("currency")}
                            </th>
                            <th onClick={() => sortCurrencies("currencysymbol")}>
                                {translations.currencysymbol} {renderSortIcon("currencysymbol")}
                            </th>
                            <th onClick={() => sortCurrencies("currencyposition")}>
                                {translations.CurrencyPosition} {renderSortIcon("currencyposition")}
                            </th>
                            <th onClick={() => sortCurrencies("status")}>
                                {translations.status} {renderSortIcon("status")}
                            </th>
                            <th>{translations.action}</th>
                        </tr>
                    </thead>
                    <tbody>
                        {visibleCurrencies.length > 0 ? (
                            visibleCurrencies.map((currency) => (
                                <tr key={currency.currencyid}>
                                    <td>{currency.countryname}</td>
                                    <td>{currency.currency}</td>
                                    <td>{currency.currencysymbol}</td>
                                    <td>{getCurrencyPositionText(currency.currencyposition)}</td>
                                    <td>
                                        <CustomSwitch checked={currency.status} onChange={() => handleStatusChange(currency)} />
                                    </td>
                                    <td>
                                        <EditButton onClick={() => handleEditClick(currency._id)} />
                                        <DeleteButton onClick={() => handleDeleteClick(currency)} />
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
            )}
        </div>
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
                onDelete={() => deleteCurrency(selectedCurrency.currencyid)}
                name={selectedCurrency?.currency}
                message={translations.currency}
                headingname={translations.deletecurrency}
            />
        )}
        {successMessage && (
            <AlertMessage message={successMessage} onClose={handleCloseAlert} />
        )}
    </>);
}

export default GetCurrency;