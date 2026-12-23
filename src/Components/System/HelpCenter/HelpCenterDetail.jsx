import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import SendIcon from '@mui/icons-material/Send';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useLanguage } from '../../../Context/LanguageContext';
import { useAuth } from '../../../Middleware/Auth';
import DetailSkeleton from '../../../Pages/Custom/DetailSkeleton';
import AlertMessage from '../../../Pages/Custom/AlertMessage';
import WarningModal from '../../../Pages/Custom/WarningModal';
import '../../../Scss/System/HelpCenter/helpcenterdetail.scss';
import CheckToken from '../../../utils/CheckToken';
import HandleUnauthorized from '../../../utils/HandleUnauthorized';

const getTicketMessages = (ticket) => ticket?.messsages || ticket?.messages || [];

const getMessageText = (message) => {
    if (typeof message === 'string') return message;
    return message?.message || '';
};

const isAdminMessage = (message) => (message?.usertype || '').toLowerCase() === 'admin';

const getResolvedBy = (ticket) => {
    const value = ticket?.resolvedby;
    return typeof value === 'string' ? value : '';
};

const HelpCenterDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { translations } = useLanguage();
    const { logoutUser } = useAuth();
    const adminPanelBackendPath = import.meta.env.VITE_BACKEND_URL;
    const tokenname = import.meta.env.VITE_AdminTOKEN_NAME;
    const token = localStorage.getItem(tokenname);
    const messagesPanelRef = useRef(null);

    const [loading, setLoading] = useState(true);
    const [resolving, setResolving] = useState(false);
    const [sending, setSending] = useState(false);
    const [warningMessage, setWarningMessage] = useState('');
    const [showWarning, setShowWarning] = useState(false);
    const [successMessage, setSuccessMessage] = useState('');
    const [ticket, setTicket] = useState(null);
    const [messageText, setMessageText] = useState('');

    const getStatusLabel = useCallback(
        (status) => {
            const key = (status || '').toLowerCase();
            const statusMap = {
                pending: translations.pending,
                open: translations.helpcenteropen,
                resolved: translations.helpcenterresolved,
            };
            return statusMap[key] || status || '-';
        },
        [translations],
    );

    const getUserTypeLabel = (usertype) => {
        const key = (usertype || '').toLowerCase();
        const typeMap = {
            admin: translations.System,
            owner: translations.Owner,
            employee: translations.Employee,
            customer: translations.Customer,
        };
        return typeMap[key] || usertype || '-';
    };

    const getStatusClass = (status) => {
        const key = (status || '').toLowerCase();
        if (key === 'pending') return 'status-pending';
        if (key === 'open') return 'status-open';
        if (key === 'resolved') return 'status-resolved';
        return 'status-default';
    };

    const fetchHelpCenterDetail = useCallback(async () => {
        if (!CheckToken(token, logoutUser, navigate)) return;

        setLoading(true);
        try {
            const response = await fetch(
                `${adminPanelBackendPath}/System/GetHelpCenterDetail/${id}`,
                {
                    method: 'GET',
                    headers: {
                        Authorization: `Bearer ${token}`,
                        'Content-Type': 'application/json',
                        'x-user': 'admin',
                    },
                },
            );

            const result = await response.json();
            if (HandleUnauthorized(result, logoutUser, navigate)) return;

            if (response.ok) {
                const ticketData = result.helpCenter || result.helpcenter || result;
                setTicket(ticketData);
                if (ticketData?.ticketid) {
                    document.title = `#${ticketData.ticketid} - ${translations.helpcenterdetails}`;
                }
            } else {
                const errorMessages = {
                    'Help center not found': translations.helpcenternotfound,
                    'Server error': translations.servererror,
                };
                setWarningMessage(errorMessages[result.message] || translations.servererror);
                setShowWarning(true);
            }
        } catch {
            setWarningMessage(translations.servererror);
            setShowWarning(true);
        } finally {
            setLoading(false);
        }
    }, [id, token, navigate, logoutUser, adminPanelBackendPath, translations]);

    useEffect(() => {
        if (translations.helpcenterdetails) document.title = translations.helpcenterdetails;
    }, [translations]);

    useEffect(() => {
        fetchHelpCenterDetail();
    }, [fetchHelpCenterDetail]);

    useEffect(() => {
        const panel = messagesPanelRef.current;
        if (panel) {
            panel.scrollTop = panel.scrollHeight;
        }
    }, [ticket?.messsages, ticket?.messages]);

    const handleResolveTicket = async () => {
        if (!ticket || (ticket.status || '').toLowerCase() === 'resolved') return;
        if (!CheckToken(token, logoutUser, navigate)) return;

        setResolving(true);
        try {
            const response = await fetch(
                `${adminPanelBackendPath}/System/ResolveHelpCenter/${id}`,
                {
                    method: 'PUT',
                    headers: {
                        Authorization: `Bearer ${token}`,
                        'Content-Type': 'application/json',
                        'x-user': 'admin',
                    },
                    body: JSON.stringify({ usertype: 'admin', status: 'Resolved' }),
                },
            );

            const result = await response.json();
            if (HandleUnauthorized(result, logoutUser, navigate)) return;

            if (response.ok) {
                const updatedTicket = result.helpCenter || result.helpcenter;
                setTicket((prev) => ({
                    ...prev,
                    ...updatedTicket,
                    status: updatedTicket?.status,
                    updatedAt: updatedTicket?.updatedAt,
                    resolvedby: updatedTicket?.resolvedby,
                }));
                setSuccessMessage(translations.resolvehelpcentersuccessfull);
            } else {
                const errorMessages = {
                    'Help center not found': translations.helpcenternotfound,
                    'Help center ticket not found': translations.helpcenternotfound,
                    'Help center ticket is already resolved': translations.helpcenteralreadyresolved,
                    'Server error': translations.servererror,
                };
                setWarningMessage(errorMessages[result.message] || translations.servererror);
                setShowWarning(true);
            }
        } catch {
            setWarningMessage(translations.servererror);
            setShowWarning(true);
        } finally {
            setResolving(false);
        }
    };

    const handleSendMessage = async () => {
        const trimmed = messageText.trim();
        if (!trimmed) {
            setWarningMessage(translations.entermessage);
            setShowWarning(true);
            return;
        }

        if (!CheckToken(token, logoutUser, navigate)) return;

        setSending(true);
        try {
            const response = await fetch(
                `${adminPanelBackendPath}/System/AddHelpCenterMessage/${id}`,
                {
                    method: 'POST',
                    headers: {
                        Authorization: `Bearer ${token}`,
                        'Content-Type': 'application/json',
                        'x-user': 'admin',
                    },
                    body: JSON.stringify({ message: trimmed, usertype: 'admin' }),
                },
            );

            const result = await response.json();
            if (HandleUnauthorized(result, logoutUser, navigate)) return;

            if (response.ok) {
                const updatedTicket = result.helpCenter || result.helpcenter;
                if (updatedTicket) {
                    setTicket(updatedTicket);
                } else {
                    await fetchHelpCenterDetail();
                }
                setMessageText('');
                setSuccessMessage(translations.addhelpcentermessagesuccessfull);
            } else {
                const errorMessages = {
                    'Help center not found': translations.helpcenternotfound,
                    'Cannot send message on resolved ticket': translations.helpcenterresolvednomessage,
                    'Message is required': translations.entermessage,
                    'Server error': translations.servererror,
                };
                setWarningMessage(errorMessages[result.message] || translations.servererror);
                setShowWarning(true);
            }
        } catch {
            setWarningMessage(translations.servererror);
            setShowWarning(true);
        } finally {
            setSending(false);
        }
    };

    const handleMessageKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSendMessage();
        }
    };

    const messages = getTicketMessages(ticket);
    const resolvedBy = getResolvedBy(ticket);
    const isResolved = (ticket?.status || '').toLowerCase() === 'resolved';

    return (
        <>
            {showWarning && <WarningModal message={warningMessage} onClose={() => setShowWarning(false)} />}
            {successMessage && (
                <AlertMessage message={successMessage} onClose={() => setSuccessMessage('')} />
            )}
            <div className="HelpCenterDetail-container">
                <div className="helpcenterdetail-container">
                    <div className="helpcenterdetail-page-head">
                        <h6 className="helpcenterdetail-headingname">{translations.helpcenterdetails}</h6>
                        <button
                            type="button"
                            className="helpcenterdetail-back"
                            onClick={() => navigate('/System/HelpCenter')}
                        >
                            <ArrowBackIcon className="helpcenterdetail-back-icon" aria-hidden />
                            {translations.back}
                        </button>
                    </div>
                    <div className="helpcenterdetail-content">
                        {loading ? (
                            <DetailSkeleton />
                        ) : ticket ? (
                            <>
                                <div className="helpcenterdetail-header">
                                    <p className="helpcenterdetail-ticket">
                                        <strong>{translations.ticketid}:</strong> #{ticket.ticketid}
                                    </p>
                                    <div className="helpcenterdetail-header-actions">
                                        <span className={`status-badge ${getStatusClass(ticket.status)}`}>
                                            {getStatusLabel(ticket.status)}
                                        </span>
                                        {!isResolved && (
                                            <button
                                                type="button"
                                                className="helpcenterdetail-resolve-btn"
                                                onClick={handleResolveTicket}
                                                disabled={resolving}
                                            >
                                                {resolving ? translations.saving : translations.helpcenterresolved}
                                            </button>
                                        )}
                                    </div>
                                </div>

                                <div className="helpcenterdetail-layout">
                                    <div className="helpcenterdetail-left">
                                        <div className="detail-dates-row">
                                            <div className="detail-item">
                                                <span className="detail-label">{translations.username}</span>
                                                <span className="detail-value">{ticket.username || '—'}</span>
                                            </div>
                                            <div className="detail-item">
                                                <span className="detail-label">{translations.usertype}</span>
                                                <span className="detail-value">{getUserTypeLabel(ticket.usertype)}</span>
                                            </div>
                                        </div>

                                        <div className="detail-item">
                                            <span className="detail-label">{translations.issuename}</span>
                                            <span className="detail-value">{ticket.issuename || '—'}</span>
                                        </div>

                                        <div className="detail-item">
                                            <span className="detail-label">{translations.Description}</span>
                                            <p className="detail-description">{ticket.description || '—'}</p>
                                        </div>

                                        <div className="detail-dates-row">
                                            <div className="detail-item">
                                                <span className="detail-label">{translations.CreatedDate}</span>
                                                <span className="detail-value">{ticket.createdAt || '—'}</span>
                                            </div>
                                            <div className="detail-item">
                                                <span className="detail-label">{translations.updateddate}</span>
                                                <span className="detail-value">{ticket.updatedAt || '—'}</span>
                                            </div>
                                        </div>

                                        {resolvedBy && (
                                            <div className="detail-item">
                                                <span className="detail-label">{translations.resolvedby}</span>
                                                <span className="detail-value">{resolvedBy}</span>
                                            </div>
                                        )}
                                    </div>

                                    <div className="helpcenterdetail-right">
                                        <div
                                            className={`helpcenterdetail-messages-container${isResolved ? ' helpcenterdetail-messages-container--resolved' : ''}`}
                                        >
                                            <div className="helpcenterdetail-messages-panel" ref={messagesPanelRef}>
                                                {messages.length > 0 ? (
                                                    messages.map((message, index) => {
                                                        const adminMessage = isAdminMessage(message);
                                                        return (
                                                            <div
                                                                key={message._id || index}
                                                                className={`helpcenterdetail-message-row ${adminMessage ? 'message-row-admin' : 'message-row-other'}`}
                                                            >
                                                                <div className="helpcenterdetail-message-group">
                                                                    <div
                                                                        className={`helpcenterdetail-message-card ${adminMessage ? 'message-card-admin' : 'message-card-other'}`}
                                                                    >
                                                                        <p className="message-text">
                                                                            {getMessageText(message) || '—'}
                                                                        </p>
                                                                        {(message?.username || message?.createdAt) && (
                                                                            <div className="message-meta">
                                                                                {message?.username && (
                                                                                    <span className="message-username">{message.username}</span>
                                                                                )}
                                                                                {message?.createdAt && (
                                                                                    <span className="message-date">{message.createdAt}</span>
                                                                                )}
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        );
                                                    })
                                                ) : (
                                                    <p className="detail-empty">{translations.nomessages}</p>
                                                )}
                                            </div>

                                            {!isResolved && (
                                                <div className="helpcenterdetail-compose">
                                                    <input
                                                        id="helpcenter-message"
                                                        type="text"
                                                        className="helpcenterdetail-message-input"
                                                        placeholder={translations.entermessage}
                                                        value={messageText}
                                                        onChange={(e) => setMessageText(e.target.value)}
                                                        onKeyDown={handleMessageKeyDown}
                                                        disabled={sending}
                                                        autoComplete="off"
                                                    />
                                                    <button
                                                        type="button"
                                                        className="helpcenterdetail-send-btn"
                                                        onClick={handleSendMessage}
                                                        disabled={sending || !messageText.trim()}
                                                        aria-label={translations.sendmessage}
                                                        title={translations.sendmessage}
                                                    >
                                                        <SendIcon className="helpcenterdetail-send-icon" aria-hidden />
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </>
                        ) : null}
                    </div>
                </div>
            </div>
        </>
    );
};

export default HelpCenterDetail;