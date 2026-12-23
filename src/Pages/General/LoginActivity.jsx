import ArrowDownward from '@mui/icons-material/ArrowDownward';
import ArrowUpward from '@mui/icons-material/ArrowUpward';
import UnfoldMore from '@mui/icons-material/UnfoldMore';
import { useEffect, useState } from 'react';
import { useNavigate } from "react-router-dom";
import { useAuth } from '../../Middleware/Auth';
import AlertMessage from '../Custom/AlertMessage';
import TableSkeleton from '../Custom/TableSkeleton';
import Pagination from '../Custom/Pagination';
import SearchInput from '../Custom/SearchInput';
import WarningModal from '../Custom/WarningModal';
import "../../Scss/General/loginactivity.scss";
import { useLanguage } from '../../Context/LanguageContext';
import CheckToken from '../../utils/CheckToken';
import HandleUnauthorized from '../../utils/HandleUnauthorized';

const LoginActivity = () => {
    const { logoutUser } = useAuth();
    const navigate = useNavigate();
    const { translations } = useLanguage();
    const adminPanelBackendPath = import.meta.env.VITE_BACKEND_URL;
    const [loading, setLoading] = useState(true);
    const [warningMessage, setWarningMessage] = useState("");
    const [showWarning, setShowWarning] = useState(false);
    const [successMessage, setSuccessMessage] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const tokenname = import.meta.env.VITE_AdminTOKEN_NAME;
    const token = localStorage.getItem(tokenname);
    const [sortColumn, setSortColumn] = useState(null);
    const [sortDirection, setSortDirection] = useState("asc");
    const [activities, setActivities] = useState([]);
    const [searchValue, setSearchValue] = useState("");

    useEffect(() => {
        if (translations.LoginActivity) document.title = translations.LoginActivity;
    }, [translations]);

    useEffect(() => {
        const fetchLoginActivity = async () => {
            if (!CheckToken(token, logoutUser, navigate)) return;
            try {
                setLoading(true);
                const endpoint = `${adminPanelBackendPath}/General/admin/GetLoginActivity`;

                const response = await fetch(endpoint, {
                    method: "GET",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json",
                        "x-user": "admin"
                    },
                });
                const data = await response.json();
                if (HandleUnauthorized(data, logoutUser, navigate)) return;
                if (response.ok) {
                    setActivities(data.activities || []);
                } else {
                    setWarningMessage(data.message || translations.servererror);
                    setShowWarning(true);
                }
            } catch {
                setWarningMessage(translations.servererror);
                setShowWarning(true);
            } finally {
                setLoading(false);
            }
        };

        fetchLoginActivity();
    }, [navigate, logoutUser, token, adminPanelBackendPath, translations]);

    const sortActivities = (column) => {
        const direction = sortColumn === column && sortDirection === "asc" ? "desc" : "asc";
        setSortColumn(column);
        setSortDirection(direction);
        setActivities([...activities].sort((a, b) => (a[column] > b[column] ? 1 : -1) * (direction === "asc" ? 1 : -1)));
    };

    const renderSortIcon = (column) => (
        sortColumn !== column ? <UnfoldMore fontSize="small" /> : sortDirection === "asc" ? <ArrowUpward fontSize="small" /> : <ArrowDownward fontSize="small" />
    );

    const filteredActivities = activities.filter((activity) => {
        const searchLower = searchValue.toLowerCase();
        return (
            (activity.device && activity.device.toLowerCase().includes(searchLower)) ||
            (activity.ipaddress && activity.ipaddress.toLowerCase().includes(searchLower)) ||
            (activity.location && activity.location.toLowerCase().includes(searchLower)) ||
            (activity.browserdetails && activity.browserdetails.toLowerCase().includes(searchLower)) ||
            (activity.loginFormatted && activity.loginFormatted.toLowerCase().includes(searchLower)) ||
            (activity.login && new Date(activity.login).toLocaleString().toLowerCase().includes(searchLower))
        );
    });

    const totalRecords = filteredActivities.length;
    const totalPages = Math.ceil(filteredActivities.length / pageSize);
    const visibleActivities = filteredActivities.slice((currentPage - 1) * pageSize, currentPage * pageSize);

    return (
        <>
            {showWarning && <WarningModal message={warningMessage} onClose={() => setShowWarning(false)} />}
            {successMessage && <AlertMessage message={successMessage} onClose={() => setSuccessMessage("")} />}
            <div className="LoginActivity-container">
                <div className="login-activity-container">
                    <h6 className="login-activity-headingname">{translations.LoginActivity}</h6>
                    <div className="login-activity-form-container">
                        <div className="login-activity-header">
                            <SearchInput
                                placeholder={translations.searchPlaceholder}
                                value={searchValue}
                                onChange={(e) => {
                                    setSearchValue(e.target.value);
                                    setCurrentPage(1);
                                }}
                            />
                        </div>
                        {loading ? (
                            <TableSkeleton columns={5} rows={7} />
                        ) : (
                            <div className="tablediv">
                                <table className="loginactivitytable">
                                    <thead>
                                        <tr>
                                            <th onClick={() => sortActivities("device")}>{translations.device} {renderSortIcon("device")}</th>
                                            <th onClick={() => sortActivities("ipaddress")}>{translations.ipaddress} {renderSortIcon("ipaddress")}</th>
                                            <th onClick={() => sortActivities("location")}>{translations.location} {renderSortIcon("location")}</th>
                                            <th onClick={() => sortActivities("browserdetails")}>{translations.browserdetails} {renderSortIcon("browserdetails")}</th>
                                            <th onClick={() => sortActivities("login")}>{translations.logintime} {renderSortIcon("login")}</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {visibleActivities.length > 0 ? (
                                            visibleActivities.map((activity) => (
                                                <tr key={activity.loginacitivityid || activity._id}>
                                                    <td>{activity.device}</td>
                                                    <td>{activity.ipaddress}</td>
                                                    <td>{activity.location}</td>
                                                    <td className="browser-details-td" title={activity.browserdetails}>{activity.browserdetails}</td>
                                                    <td>{activity.loginFormatted || activity.login}</td>
                                                </tr>
                                            ))
                                        ) : (
                                            <tr>
                                                <td colSpan="5" style={{ textAlign: 'center' }}>
                                                    {translations.nologinactivities}
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        )}
                        {!loading && visibleActivities.length > 0 && (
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
                        )}
                    </div>
                </div>
            </div>
        </>
    );
};

export default LoginActivity;