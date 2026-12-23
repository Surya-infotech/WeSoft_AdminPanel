import { useState, useEffect, useRef } from 'react';
import MailOutlineIcon from '@mui/icons-material/MailOutline';
import SendIcon from '@mui/icons-material/Send';
import VisibilityIcon from '@mui/icons-material/Visibility';
import EditIcon from '@mui/icons-material/Edit';
import GroupIcon from '@mui/icons-material/Group';
import PersonIcon from '@mui/icons-material/Person';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import CircularProgress from '@mui/material/CircularProgress';

const ContactEmailModal = ({
    open,
    onClose,
    mode = 'selected', // 'all' | 'selected' | 'single'
    selectedContacts = [],
    totalCount = 0,
    onSuccess,
    translations = {},
}) => {
    const adminPanelBackendPath = import.meta.env.VITE_BACKEND_URL;
    const tokenname = import.meta.env.VITE_AdminTOKEN_NAME;
    const token = localStorage.getItem(tokenname);

    const textareaRef = useRef(null);
    const [subject, setSubject] = useState('');
    const [message, setMessage] = useState('');
    const [activeTab, setActiveTab] = useState('edit'); // 'edit' | 'preview'
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [confirmAllOpen, setConfirmAllOpen] = useState(false);

    useEffect(() => {
        if (open) {
            setErrorMsg('');
            setActiveTab('edit');
            setConfirmAllOpen(false);
            setSubject('');
            setMessage('');
        }
    }, [open]);

    if (!open) return null;

    const handleInsertTag = (tag) => {
        const textarea = textareaRef.current;
        if (!textarea) {
            setMessage((prev) => (prev ? `${prev} ${tag}` : tag));
            return;
        }

        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const currentVal = textarea.value || '';

        if (typeof start === 'number' && typeof end === 'number') {
            const before = currentVal.substring(0, start);
            const after = currentVal.substring(end);
            const nextValue = `${before}${tag}${after}`;
            setMessage(nextValue);

            setTimeout(() => {
                textarea.focus();
                const newPos = start + tag.length;
                textarea.setSelectionRange(newPos, newPos);
            }, 0);
        } else {
            setMessage((prev) => (prev ? `${prev} ${tag}` : tag));
        }
    };

    const getRecipientSummary = () => {
        if (mode === 'all') {
            return {
                title: `${translations.allcontacts} (${totalCount} ${translations.recipients})`,
                badge: translations.broadcasttoall,
                icon: <GroupIcon fontSize="small" />,
            };
        }
        if (mode === 'single' && selectedContacts.length === 1) {
            const c = selectedContacts[0];
            return {
                title: `${c.fullname || translations.contact} <${c.email}>`,
                badge: translations.singlerecipient,
                icon: <PersonIcon fontSize="small" />,
            };
        }
        return {
            title: `${selectedContacts.length} ${translations.selectedcontacts}`,
            badge: `${selectedContacts.length} ${translations.selected}`,
            icon: <CheckCircleOutlineIcon fontSize="small" />,
        };
    };

    const recipientSummary = getRecipientSummary();

    const getPreviewBody = () => {
        if (!message) return '';
        const sampleName = selectedContacts.length > 0 && selectedContacts[0].fullname
            ? selectedContacts[0].fullname
            : 'Mateo Rodriguez';
        const sampleEmail = selectedContacts.length > 0 && selectedContacts[0].email
            ? selectedContacts[0].email
            : 'mateo.rodriguez@tapasbarcelona.es';
        const sampleDate = new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });

        return message
            .replace(/\{\{name\}\}/gi, sampleName)
            .replace(/\{\{fullname\}\}/gi, sampleName)
            .replace(/\{\{email\}\}/gi, sampleEmail)
            .replace(/\{\{date\}\}/gi, sampleDate);
    };

    const handleSendSubmit = async () => {
        if (!subject.trim()) {
            setErrorMsg(translations.subjectRequired);
            return;
        }
        if (!message.trim()) {
            setErrorMsg(translations.messageRequired);
            return;
        }

        // If broadcasting to all, show safety confirmation first
        if (mode === 'all' && !confirmAllOpen) {
            setConfirmAllOpen(true);
            return;
        }

        setErrorMsg('');
        setIsSubmitting(true);
        try {
            const payload = {
                mode,
                contactIds: mode === 'all' ? [] : selectedContacts.map((c) => c._id),
                singleEmail: mode === 'single' && selectedContacts[0] ? selectedContacts[0].email : undefined,
                singleName: mode === 'single' && selectedContacts[0] ? selectedContacts[0].fullname : undefined,
                subject: subject.trim(),
                message: message.trim(),
            };

            const response = await fetch(`${adminPanelBackendPath}/System/SendContactEmail`, {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json',
                    'x-user': 'admin',
                },
                body: JSON.stringify(payload),
            });

            const data = await response.json();
            if (!response.ok) {
                setErrorMsg(data.message || translations.servererror);
                return;
            }

            if (onSuccess) {
                onSuccess(data.message || translations.emaildispatchedsuccess);
            }
            onClose();
        } catch {
            setErrorMsg(translations.servererror);
        } finally {
            setIsSubmitting(false);
            setConfirmAllOpen(false);
        }
    };

    return (
        <div
            className="modal fade show contact-email-modal"
            style={{ display: 'block' }}
            tabIndex="-1"
            role="dialog"
            aria-modal="true"
        >
            <div className="contact-email-modal-backdrop" onClick={!isSubmitting ? onClose : undefined} />
            <div className="contact-email-modal-dialog-wrapper">
                <div className="modal-dialog modal-dialog-centered modal-lg">
                    <div className="modal-content">
                        {/* Header */}
                        <div className="modal-header">
                            <div className="contact-email-header-title">
                                <MailOutlineIcon className="contact-email-header-icon" />
                                <div>
                                    <h5 className="modal-title mb-0">
                                        {mode === 'all'
                                            ? translations.sendemailallcontacts
                                            : mode === 'single'
                                                ? translations.replytocontact
                                                : `${translations.sendemailselected} (${selectedContacts.length})`}
                                    </h5>
                                    <span className="contact-email-header-subtitle">
                                        {translations.awssesdeliverynote}
                                    </span>
                                </div>
                            </div>
                            <button
                                type="button"
                                className="btn-close"
                                onClick={onClose}
                                disabled={isSubmitting}
                                aria-label={translations.Close}
                            />
                        </div>

                        {/* Body */}
                        <div className="modal-body contact-email-modal-body">
                            {errorMsg && (
                                <div className="alert alert-danger contact-email-alert" role="alert">
                                    {errorMsg}
                                </div>
                            )}

                            {/* Recipient Target Banner */}
                            <div className="contact-email-recipient-banner">
                                <div className="recipient-banner-left">
                                    {recipientSummary.icon}
                                    <span className="recipient-banner-title">{recipientSummary.title}</span>
                                </div>
                                <span className={`recipient-banner-badge ${mode}`}>{recipientSummary.badge}</span>
                            </div>

                            {/* Selected Contacts preview list if 2-5 contacts selected */}
                            {mode === 'selected' && selectedContacts.length > 0 && selectedContacts.length <= 6 && (
                                <div className="contact-email-chips-list">
                                    {selectedContacts.map((c) => (
                                        <span key={c._id} className="contact-email-chip" title={c.email}>
                                            <strong>{c.fullname || translations.lead}</strong> &lt;{c.email}&gt;
                                        </span>
                                    ))}
                                </div>
                            )}

                            {/* Subject */}
                            <div className="form-group">
                                <label htmlFor="contactEmailSubject">
                                    {translations.emailsubject} <span className="text-danger">*</span>
                                </label>
                                <input
                                    type="text"
                                    id="contactEmailSubject"
                                    name="contact_email_subject"
                                    autoComplete="off"
                                    placeholder={translations.entersubjectplaceholder}
                                    value={subject}
                                    onChange={(e) => setSubject(e.target.value)}
                                    disabled={isSubmitting}
                                />
                            </div>

                            {/* Tabs: Edit / Preview */}
                            <div className="contact-email-tabs-wrapper">
                                <div className="contact-email-tabs" role="tablist">
                                    <button
                                        type="button"
                                        className={`contact-email-tab ${activeTab === 'edit' ? 'active' : ''}`}
                                        onClick={() => setActiveTab('edit')}
                                    >
                                        <EditIcon fontSize="small" /> {translations.editmessage}
                                    </button>
                                    <button
                                        type="button"
                                        className={`contact-email-tab ${activeTab === 'preview' ? 'active' : ''}`}
                                        onClick={() => setActiveTab('preview')}
                                    >
                                        <VisibilityIcon fontSize="small" /> {translations.livepreview}
                                    </button>
                                </div>

                                {activeTab === 'edit' && (
                                    <div className="contact-email-variable-helpers">
                                        <span className="variable-helpers-label">{translations.insertvariable}</span>
                                        <button
                                            type="button"
                                            className="variable-btn"
                                            onMouseDown={(e) => e.preventDefault()}
                                            onClick={() => handleInsertTag('{{name}}')}
                                            title={translations.replacecontactname}
                                        >
                                            + {'{{name}}'}
                                        </button>
                                        <button
                                            type="button"
                                            className="variable-btn"
                                            onMouseDown={(e) => e.preventDefault()}
                                            onClick={() => handleInsertTag('{{email}}')}
                                            title={translations.replacerecipientemail}
                                        >
                                            + {'{{email}}'}
                                        </button>
                                        <button
                                            type="button"
                                            className="variable-btn"
                                            onMouseDown={(e) => e.preventDefault()}
                                            onClick={() => handleInsertTag('{{date}}')}
                                            title={translations.replacetodaysdate}
                                        >
                                            + {'{{date}}'}
                                        </button>
                                    </div>
                                )}
                            </div>

                            {/* Editor View */}
                            {activeTab === 'edit' ? (
                                <div className="contact-email-editor-container">
                                    <textarea
                                        ref={textareaRef}
                                        className="contact-email-textarea"
                                        rows={8}
                                        name="contact_email_message"
                                        autoComplete="off"
                                        placeholder={translations.writemessagecontactplaceholder}
                                        value={message}
                                        onChange={(e) => setMessage(e.target.value)}
                                        disabled={isSubmitting}
                                    />
                                </div>
                            ) : (
                                /* Live Preview View */
                                <div className="contact-email-preview-box">
                                    <div className="preview-top-bar">
                                        <span className="preview-label">{translations.subject}</span>
                                        <span className="preview-subject">{subject || translations.nosubject}</span>
                                    </div>
                                    <div className="preview-body-content">
                                        {getPreviewBody() ? (
                                            getPreviewBody()
                                                .split('\n\n')
                                                .map((para, idx) => (
                                                    <p key={idx}>{para}</p>
                                                ))
                                        ) : (
                                            <p className="text-muted fst-italic">
                                                {translations.nomessagepreview}
                                            </p>
                                        )}
                                    </div>
                                    <div className="preview-footer-note">
                                        &copy; {new Date().getFullYear()} SavoryOps Technologies. {translations.replyto} info@savoryops.com
                                    </div>
                                </div>
                            )}

                            {/* Safety Confirmation for 'All' */}
                            {confirmAllOpen && (
                                <div className="contact-email-confirm-all-banner">
                                    <div className="confirm-icon-box">⚠️</div>
                                    <div className="confirm-text-box">
                                        <strong>{translations.confirmbroadcast}</strong> {translations.abouttosendemailto}{' '}
                                        <strong>{totalCount} {translations.contactsplural}</strong>. {translations.areyousureproceed}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Footer Actions */}
                        <div className="modal-footer contact-email-modal-footer">
                            <button
                                type="button"
                                className="btn btn-outline-secondary"
                                onClick={onClose}
                                disabled={isSubmitting}
                            >
                                {translations.cancel}
                            </button>

                            <button
                                type="button"
                                className="btn btn-success contact-email-send-btn"
                                onClick={handleSendSubmit}
                                disabled={isSubmitting || !subject.trim() || !message.trim()}
                            >
                                {isSubmitting ? (
                                    <>
                                        <CircularProgress size={16} color="inherit" className="me-2" />
                                        {translations.sending}
                                    </>
                                ) : confirmAllOpen ? (
                                    <>
                                        <SendIcon fontSize="small" className="me-1" />
                                        {translations.yessendtoall} ({totalCount})
                                    </>
                                ) : (
                                    <>
                                        <SendIcon fontSize="small" className="me-1" />
                                        {mode === 'all'
                                            ? `${translations.sendtoall} (${totalCount})`
                                            : mode === 'single'
                                                ? translations.sendreply
                                                : `${translations.sendtoselected} (${selectedContacts.length})`}
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ContactEmailModal;
