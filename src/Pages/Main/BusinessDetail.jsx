import { useEffect, useState, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AlertMessage from '../Custom/AlertMessage';
import WarningModal from '../Custom/WarningModal';
import { useLanguage } from '../../Context/LanguageContext';
import GetBusinessDetail from '../../Components/Main/BusinessDetail/GetBusinessDetail';
import '../../Scss/Main/Business/BusinessDetail.scss';

const BusinessDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { translations } = useLanguage();
    const [alertMessage, setAlertMessage] = useState('');
    const [warningMessage, setWarningMessage] = useState('');
    const [businessName, setBusinessName] = useState('');

    useEffect(() => {
        const title = businessName
            ? `${businessName} - ${translations.businessdetails}`
            : `${translations.businessdetails} | SavoryOps`;
        document.title = title;
    }, [businessName, translations]);

    const handleNameLoaded = useCallback((name) => {
        setBusinessName((prev) => (prev !== name ? name : prev));
    }, []);

    const handleError = useCallback((msg) => {
        setWarningMessage(msg);
    }, []);

    const handleSuccess = useCallback((msg) => {
        setAlertMessage(msg);
    }, []);

    return (
        <div className="BusinessDetail-container">
            <div className="businessdetail-container">
                <div className="businessdetail-page-head">
                    <h6 className="businessdetail-headingname">
                        {translations.businessdetails}
                    </h6>
                    <button
                        type="button"
                        className="businessdetail-back"
                        onClick={() => navigate('/Home/Business')}
                    >
                        <ArrowBackIcon className="businessdetail-back-icon" aria-hidden />
                        {translations.back}
                    </button>
                </div>
                <div className="businessdetail-form-container">
                    {alertMessage && <AlertMessage message={alertMessage} onClose={() => setAlertMessage('')} />}
                    {warningMessage && <WarningModal message={warningMessage} onClose={() => setWarningMessage('')} />}

                    {/* Main 360° View Component */}
                    <GetBusinessDetail
                        id={id}
                        onNameLoaded={handleNameLoaded}
                        onError={handleError}
                        onSuccess={handleSuccess}
                    />
                </div>
            </div>
        </div>
    );
};

export default BusinessDetail;
