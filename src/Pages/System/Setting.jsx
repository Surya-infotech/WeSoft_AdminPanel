import SettingsSuggestIcon from '@mui/icons-material/SettingsSuggest';
import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from "react-router-dom";
import General from '../../Components/System/Setting/General';
import "../../Scss/System/Setting/setting.scss";
import AlertMessage from '../Custom/AlertMessage';
import WarningModal from '../Custom/WarningModal';
import { useLanguage } from '../../Context/LanguageContext';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import FiscalYear from '../../Components/System/Setting/FiscalYear';
import FacebookIcon from '@mui/icons-material/Facebook';
import Socialmedia from '../../Components/System/Setting/Socialmedia';
import Misc from '../../Components/System/Setting/Misc';
import MiscellaneousServicesIcon from '@mui/icons-material/MiscellaneousServices';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import InvoiceSetting from '../../Components/System/Setting/InvoiceSetting';
import ReferralSetting from '../../Components/System/Setting/ReferralSetting';
import RedeemIcon from '@mui/icons-material/Redeem';
import PaymentIcon from '@mui/icons-material/Payment';
import PaymentGatewaySetting from '../../Components/System/Setting/PaymentGatewaySetting';
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';
import Currency from '../../Components/System/Setting/Currency';
import PercentIcon from '@mui/icons-material/Percent';
import Tax from '../../Components/System/Setting/Tax';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import AiSetting from '../../Components/System/Setting/AiSetting';

const Setting = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { translations } = useLanguage();
    const [alertMessage, setAlertMessage] = useState("");
    const [warningMessage, setWarningMessage] = useState("");
    const [activeTabId, setActiveTabId] = useState('general');

    /** Lower priority number = shown first in the tab list. */
    const tabs = useMemo(
        () =>
            [
                {
                    id: 'general',
                    priority: 1,
                    title: translations.generalsettings,
                    icon: <SettingsSuggestIcon />,
                    content: <General />,
                },
                {
                    id: 'paymentgateway',
                    priority: 2,
                    title: translations.paymentgateways,
                    icon: <PaymentIcon />,
                    content: <PaymentGatewaySetting />,
                },
                {
                    id: 'aisetting',
                    priority: 3,
                    title: translations.aisetting,
                    icon: <AutoAwesomeIcon />,
                    content: <AiSetting />,
                },
                {
                    id: 'currency',
                    priority: 4,
                    title: translations.currency,
                    icon: <AttachMoneyIcon />,
                    content: <Currency />,
                },
                {
                    id: 'tax',
                    priority: 5,
                    title: translations.Taxes,
                    icon: <PercentIcon />,
                    content: <Tax />,
                },
                {
                    id: 'fiscalyear',
                    priority: 6,
                    title: translations.fiscalyear,
                    icon: <CalendarMonthIcon />,
                    content: <FiscalYear />,
                },
                {
                    id: 'invoice',
                    priority: 7,
                    title: translations.invoicesetting,
                    icon: <ReceiptLongIcon />,
                    content: <InvoiceSetting />,
                },
                {
                    id: 'referral',
                    priority: 8,
                    title: translations.referralsetting,
                    icon: <RedeemIcon />,
                    content: <ReferralSetting />,
                },
                {
                    id: 'socialmedia',
                    priority: 9,
                    title: translations.socialmedia,
                    icon: <FacebookIcon />,
                    content: <Socialmedia />,
                },
                {
                    id: 'misc',
                    priority: 10,
                    title: translations.miscsetting,
                    icon: <MiscellaneousServicesIcon />,
                    content: <Misc />,
                },
            ].sort((a, b) => a.priority - b.priority),
        [translations],
    );

    const activeTab = tabs.find((tab) => tab.id === activeTabId) ?? tabs[0];

    useEffect(() => {
        if (location.state && location.state.message) {
            setAlertMessage(location.state.message);
            navigate(location.pathname, { replace: true, state: { ...location.state, message: undefined } });
        }
        if (location.state && location.state.warning) {
            setWarningMessage(location.state.warning);
            navigate(location.pathname, { replace: true, state: { ...location.state, warning: undefined } });
        }
        if (location.state?.activeTab !== undefined && location.state?.activeTab !== null) {
            const tabState = location.state.activeTab;
            if (typeof tabState === 'string' && tabs.some((tab) => tab.id === tabState)) {
                setActiveTabId(tabState);
            }
            navigate(location.pathname, { replace: true, state: { ...location.state, activeTab: undefined } });
        }
    }, [location, navigate, tabs]);

    return (<>
        <div className="Setting-container">
            <div className="setting-container">
                <h6 className="setting-headingname">{translations.Setting}</h6>
                <div className="setting-form-container">
                    {alertMessage && <AlertMessage message={alertMessage} onClose={() => setAlertMessage("")} />}
                    {warningMessage && <WarningModal message={warningMessage} onClose={() => setWarningMessage("")} />}

                    <div className="tabs-container">
                        {/* Vertical Tabs */}
                        <div className="vertical-tabs">
                            {tabs.map((tab) => (
                                <div
                                    key={tab.id}
                                    className={`tab-item ${activeTab.id === tab.id ? 'active' : ''}`}
                                    onClick={() => setActiveTabId(tab.id)}
                                >
                                    <span className="tab-icon">{tab.icon}</span>
                                    <span className="tab-title">{tab.title}</span>
                                </div>
                            ))}
                        </div>
                        {/* Tab Content */}
                        <div className="tab-content">
                            <div className="tab-content-body">{activeTab.content}</div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </>);
};

export default Setting;