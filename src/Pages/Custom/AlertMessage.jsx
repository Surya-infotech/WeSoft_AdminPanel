import { useState, useEffect } from 'react';
import Snackbar from '@mui/material/Snackbar';
import Alert from '@mui/material/Alert';
import Slide from '@mui/material/Slide';
import IconButton from '@mui/material/IconButton';
import CloseIcon from '@mui/icons-material/Close';
import { useLanguage } from '../../Context/LanguageContext';

const SlideLeftTransition = (props) => <Slide {...props} direction="left" />;
const SlideRightTransition = (props) => <Slide {...props} direction="right" />;

const AlertMessage = ({
    message,
    onClose,
    severity = 'success',
    autoHideDuration,
    duration = 3500,
}) => {
    const [open, setOpen] = useState(Boolean(message));
    const { translations, isRtl } = useLanguage();

    useEffect(() => {
        setOpen(Boolean(message));
    }, [message]);

    if (!message) return null;

    const handleClose = (_event, reason) => {
        if (reason === 'clickaway') return;
        setOpen(false);
        if (onClose) onClose();
    };

    const effectiveDuration = autoHideDuration !== undefined ? autoHideDuration : duration;

    return (
        <Snackbar
            open={open}
            autoHideDuration={effectiveDuration}
            onClose={handleClose}
            TransitionComponent={isRtl ? SlideRightTransition : SlideLeftTransition}
            anchorOrigin={{
                vertical: 'top',
                horizontal: isRtl ? 'left' : 'right',
            }}
            sx={{
                top: { xs: 16, sm: 24 },
                ...(isRtl ? { left: { xs: 16, sm: 24 } } : { right: { xs: 16, sm: 24 } }),
                zIndex: 99999,
                maxWidth: { xs: 'calc(100vw - 32px)', sm: 480 },
                '& .MuiAlert-root': {
                    width: '100%',
                    borderRadius: '12px',
                    boxShadow: '0 10px 30px rgba(0, 0, 0, 0.16), 0 2px 8px rgba(0, 0, 0, 0.08)',
                    backdropFilter: 'blur(10px)',
                    fontSize: '0.925rem',
                    fontWeight: 500,
                    alignItems: 'center',
                    py: 1,
                    px: 2,
                    border: '1px solid',
                    lineHeight: 1.45,
                    wordBreak: 'break-word',
                    '& .MuiAlert-icon': {
                        fontSize: '1.4rem',
                        mr: 1.5,
                        py: 0,
                    },
                    '& .MuiAlert-message': {
                        py: 0.5,
                    },
                    '&.MuiAlert-standardSuccess': {
                        backgroundColor: 'rgba(238, 250, 243, 0.96)',
                        color: '#0f5132',
                        borderColor: '#badbcc',
                    },
                    '&.MuiAlert-standardError': {
                        backgroundColor: 'rgba(253, 242, 242, 0.96)',
                        color: '#842029',
                        borderColor: '#f5c2c7',
                    },
                    '&.MuiAlert-standardWarning': {
                        backgroundColor: 'rgba(255, 249, 237, 0.96)',
                        color: '#664d03',
                        borderColor: '#ffecb5',
                    },
                    '&.MuiAlert-standardInfo': {
                        backgroundColor: 'rgba(239, 246, 255, 0.96)',
                        color: '#084298',
                        borderColor: '#b6d4fe',
                    },
                },
            }}
        >
            <Alert
                onClose={handleClose}
                severity={severity}
                action={
                    <IconButton
                        size="small"
                        aria-label={translations.Close}
                        color="inherit"
                        onClick={handleClose}
                        sx={{ p: 0.5, ml: 1 }}
                    >
                        <CloseIcon fontSize="small" />
                    </IconButton>
                }
            >
                {message}
            </Alert>
        </Snackbar>
    );
};

export default AlertMessage;