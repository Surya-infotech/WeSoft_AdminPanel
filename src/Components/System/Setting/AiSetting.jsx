import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import { useLanguage } from '../../../Context/LanguageContext';
import { useAuth } from '../../../Middleware/Auth';
import AlertMessage from '../../../Pages/Custom/AlertMessage';
import FormSkeleton from '../../../Pages/Custom/FormSkeleton';
import WarningModal from '../../../Pages/Custom/WarningModal';
import CustomSwitch from '../../../Pages/Custom/CustomSwitch';
import '../../../Scss/System/Setting/aisetting.scss';
import CheckToken from '../../../utils/CheckToken';
import HandleUnauthorized from '../../../utils/HandleUnauthorized';

const AiSetting = () => {
    const navigate = useNavigate();
    const { logoutUser } = useAuth();
    const { translations } = useLanguage();
    const adminPanelBackendPath = import.meta.env.VITE_BACKEND_URL;
    const tokenname = import.meta.env.VITE_AdminTOKEN_NAME;
    const token = localStorage.getItem(tokenname);

    const [activeTab, setActiveTab] = useState('gemini');
    const [activeProvider, setActiveProvider] = useState('gemini');

    // Gemini config
    const [geminiApiKey, setGeminiApiKey] = useState('');
    const [geminiChatModel, setGeminiChatModel] = useState('gemini-3.5-flash-lite');
    const [geminiReasoningModel, setGeminiReasoningModel] = useState('gemini-4-hydrogen');
    const [geminiStatus, setGeminiStatus] = useState(false);

    // OpenAI config
    const [openaiApiKey, setOpenaiApiKey] = useState('');
    const [openaiChatModel, setOpenaiChatModel] = useState('gpt-4o-mini');
    const [openaiReasoningModel, setOpenaiReasoningModel] = useState('gpt-4o');
    const [openaiStatus, setOpenaiStatus] = useState(false);

    // Shared guardrails
    const [defaultMonthlyQueryLimit, setDefaultMonthlyQueryLimit] = useState('500');
    const [dailyTokenCapPerOwner, setDailyTokenCapPerOwner] = useState('100000');
    const [maxTokensPerResponse, setMaxTokensPerResponse] = useState('1200');
    const [temperature, setTemperature] = useState('0.2');
    const [enableNightlyForecastCron, setEnableNightlyForecastCron] = useState(true);
    const [cronHourUtc, setCronHourUtc] = useState('2');

    // Usage summary
    const [usageData, setUsageData] = useState(null);

    const [loading, setLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [isTesting, setIsTesting] = useState(false);
    const [warningMessage, setWarningMessage] = useState('');
    const [showWarning, setShowWarning] = useState(false);
    const [successMessage, setSuccessMessage] = useState('');

    const applyServerConfig = (data) => {
        if (!data) return;
        const primary = data.activeProvider || 'gemini';
        setActiveProvider(primary);
        setActiveTab(primary);
        if (data.gemini) {
            setGeminiApiKey(data.gemini.apiKey || '');
            setGeminiChatModel(data.gemini.chatModel || 'gemini-3.5-flash-lite');
            setGeminiReasoningModel(data.gemini.reasoningModel || 'gemini-4-hydrogen');
            setGeminiStatus(Boolean(data.gemini.status));
        }
        if (data.openai) {
            setOpenaiApiKey(data.openai.apiKey || '');
            setOpenaiChatModel(data.openai.chatModel || 'gpt-4o-mini');
            setOpenaiReasoningModel(data.openai.reasoningModel || 'gpt-4o');
            setOpenaiStatus(Boolean(data.openai.status));
        }
        setDefaultMonthlyQueryLimit(String(data.defaultMonthlyQueryLimit ?? 500));
        setDailyTokenCapPerOwner(String(data.dailyTokenCapPerOwner ?? 100000));
        setMaxTokensPerResponse(String(data.maxTokensPerResponse ?? 1200));
        setTemperature(String(data.temperature ?? 0.2));
        setEnableNightlyForecastCron(data.enableNightlyForecastCron ?? true);
        setCronHourUtc(String(data.cronHourUtc ?? 2));
    };

    useEffect(() => {
        if (!CheckToken(token, logoutUser, navigate)) return;

        const fetchAll = async () => {
            try {
                setLoading(true);
                const [settingRes, usageRes] = await Promise.all([
                    fetch(`${adminPanelBackendPath}/System/GetAiSetting`, {
                        method: 'GET',
                        headers: {
                            Authorization: `Bearer ${token}`,
                            'Content-Type': 'application/json',
                            'x-user': 'admin',
                        },
                    }),
                    fetch(`${adminPanelBackendPath}/System/GetAiUsageSummary`, {
                        method: 'GET',
                        headers: {
                            Authorization: `Bearer ${token}`,
                            'Content-Type': 'application/json',
                            'x-user': 'admin',
                        },
                    }),
                ]);

                const settingJson = await settingRes.json();
                if (HandleUnauthorized(settingJson, logoutUser, navigate)) return;
                if (settingRes.ok) {
                    applyServerConfig(settingJson);
                }

                if (usageRes.ok) {
                    const usageJson = await usageRes.json();
                    setUsageData(usageJson);
                }
            } catch {
                setWarningMessage(translations.servererror);
                setShowWarning(true);
            } finally {
                setLoading(false);
            }
        };

        fetchAll();
    }, [token, navigate, logoutUser, adminPanelBackendPath, translations.servererror]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!CheckToken(token, logoutUser, navigate)) return;

        try {
            setIsSaving(true);
            const payload = {
                activeProvider,
                gemini: {
                    apiKey: geminiApiKey.trim(),
                    chatModel: geminiChatModel.trim() || 'gemini-3.5-flash-lite',
                    reasoningModel: geminiReasoningModel.trim() || 'gemini-4-hydrogen',
                    status: Boolean(geminiStatus),
                },
                openai: {
                    apiKey: openaiApiKey.trim(),
                    chatModel: openaiChatModel.trim() || 'gpt-4o-mini',
                    reasoningModel: openaiReasoningModel.trim() || 'gpt-4o',
                    status: Boolean(openaiStatus),
                },
                defaultMonthlyQueryLimit: Math.max(0, Number(defaultMonthlyQueryLimit) || 0),
                dailyTokenCapPerOwner: Math.max(0, Number(dailyTokenCapPerOwner) || 0),
                maxTokensPerResponse: Math.max(64, Number(maxTokensPerResponse) || 1200),
                temperature: Math.min(2, Math.max(0, Number(temperature) || 0.2)),
                enableNightlyForecastCron: Boolean(enableNightlyForecastCron),
                cronHourUtc: Math.min(23, Math.max(0, Number(cronHourUtc) || 0)),
            };

            const response = await fetch(`${adminPanelBackendPath}/System/UpdateAiSetting`, {
                method: 'PUT',
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json',
                    'x-user': 'admin',
                },
                body: JSON.stringify(payload),
            });

            const data = await response.json();
            if (HandleUnauthorized(data, logoutUser, navigate)) return;

            if (response.ok) {
                applyServerConfig(data);
                setSuccessMessage(translations.updateaisettingssuccessfull);
            } else {
                setWarningMessage(data?.message || translations.servererror);
                setShowWarning(true);
            }
        } catch {
            setWarningMessage(translations.servererror);
            setShowWarning(true);
        } finally {
            setIsSaving(false);
        }
    };

    const handleTestConnection = async () => {
        if (!CheckToken(token, logoutUser, navigate)) return;
        try {
            setIsTesting(true);
            const isGemini = activeTab === 'gemini';
            const response = await fetch(`${adminPanelBackendPath}/System/TestAiConnection`, {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json',
                    'x-user': 'admin',
                },
                body: JSON.stringify({
                    provider: activeTab,
                    apiKey: (isGemini ? geminiApiKey : openaiApiKey).trim(),
                    chatModel: (isGemini ? geminiChatModel : openaiChatModel).trim(),
                }),
            });

            const data = await response.json();
            if (HandleUnauthorized(data, logoutUser, navigate)) return;

            if (response.ok && data.success) {
                setSuccessMessage(
                    `${translations.aiconnectionsuccess} (${data.model}, ${data.latencyMs}ms)`
                );
            } else {
                setWarningMessage(data?.message || translations.servererror);
                setShowWarning(true);
            }
        } catch {
            setWarningMessage(translations.servererror);
            setShowWarning(true);
        } finally {
            setIsTesting(false);
        }
    };

    return (
        <>
            {showWarning && <WarningModal message={warningMessage} onClose={() => setShowWarning(false)} />}
            {successMessage && <AlertMessage message={successMessage} onClose={() => setSuccessMessage('')} />}

            <div className="AiSetting-container">
                <div className="gateway-subtabs">
                    <button
                        type="button"
                        className={`gateway-subtab-btn ${activeTab === 'gemini' ? 'active' : ''}`}
                        onClick={() => setActiveTab('gemini')}
                    >
                        <AutoAwesomeIcon fontSize="small" />
                        <span>{translations.googlegemini}</span>
                        {activeProvider === 'gemini' && (
                            <span className="active-pill">{translations.primary}</span>
                        )}
                    </button>
                    <button
                        type="button"
                        className={`gateway-subtab-btn ${activeTab === 'openai' ? 'active' : ''}`}
                        onClick={() => setActiveTab('openai')}
                    >
                        <AutoAwesomeIcon fontSize="small" />
                        <span>{translations.openai}</span>
                        {activeProvider === 'openai' && (
                            <span className="active-pill">{translations.primary}</span>
                        )}
                    </button>
                </div>

                {loading ? (
                    <FormSkeleton fields={8} />
                ) : (
                    <>
                        <div className="gateway-card">
                            <form onSubmit={handleSubmit}>
                                <div className="form-row">
                                    <div className="form-group">
                                        <label>
                                            {translations.setasprimaryprovider}
                                        </label>
                                        <CustomSwitch
                                            checked={activeProvider === activeTab}
                                            onChange={(e) => {
                                                if (e.target.checked) {
                                                    setActiveProvider(activeTab);
                                                    if (activeTab === 'gemini') {
                                                        setGeminiStatus(true);
                                                    } else {
                                                        setOpenaiStatus(true);
                                                    }
                                                } else {
                                                    setActiveProvider(
                                                        activeTab === 'gemini' ? 'openai' : 'gemini'
                                                    );
                                                }
                                            }}
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label>{translations.status}</label>
                                        <CustomSwitch
                                            checked={activeTab === 'gemini' ? geminiStatus : openaiStatus}
                                            onChange={(e) =>
                                                activeTab === 'gemini'
                                                    ? setGeminiStatus(e.target.checked)
                                                    : setOpenaiStatus(e.target.checked)
                                            }
                                        />
                                    </div>
                                </div>

                                {activeTab === 'gemini' ? (
                                    <>
                                        <div className="form-row">
                                            <div className="form-group">
                                                <label htmlFor="gemini-api-key">{translations.geminiapikey}</label>
                                                <input
                                                    type="text"
                                                    id="gemini-api-key"
                                                    placeholder="AIzaSy..."
                                                    value={geminiApiKey}
                                                    onChange={(e) => setGeminiApiKey(e.target.value)}
                                                    autoComplete="off"
                                                />
                                            </div>
                                            <div className="form-group">
                                                <label htmlFor="gemini-chat-model">{translations.chatsearchmodelid}</label>
                                                <input
                                                    type="text"
                                                    id="gemini-chat-model"
                                                    placeholder="gemini-3.5-flash-lite"
                                                    value={geminiChatModel}
                                                    onChange={(e) => setGeminiChatModel(e.target.value)}
                                                    autoComplete="off"
                                                />
                                            </div>
                                        </div>
                                        <div className="form-row">
                                            <div className="form-group">
                                                <label htmlFor="gemini-reasoning-model">{translations.forecastreasoningmodelid}</label>
                                                <input
                                                    type="text"
                                                    id="gemini-reasoning-model"
                                                    placeholder="gemini-4-hydrogen"
                                                    value={geminiReasoningModel}
                                                    onChange={(e) => setGeminiReasoningModel(e.target.value)}
                                                    autoComplete="off"
                                                />
                                            </div>
                                        </div>
                                    </>
                                ) : (
                                    <>
                                        <div className="form-row">
                                            <div className="form-group">
                                                <label htmlFor="openai-api-key">{translations.openaiapikey}</label>
                                                <input
                                                    type="text"
                                                    id="openai-api-key"
                                                    placeholder="sk-proj-..."
                                                    value={openaiApiKey}
                                                    onChange={(e) => setOpenaiApiKey(e.target.value)}
                                                    autoComplete="off"
                                                />
                                            </div>
                                            <div className="form-group">
                                                <label htmlFor="openai-chat-model">{translations.chatsearchmodelid}</label>
                                                <input
                                                    type="text"
                                                    id="openai-chat-model"
                                                    placeholder="gpt-4o-mini"
                                                    value={openaiChatModel}
                                                    onChange={(e) => setOpenaiChatModel(e.target.value)}
                                                    autoComplete="off"
                                                />
                                            </div>
                                        </div>
                                        <div className="form-row">
                                            <div className="form-group">
                                                <label htmlFor="openai-reasoning-model">{translations.forecastreasoningmodelid}</label>
                                                <input
                                                    type="text"
                                                    id="openai-reasoning-model"
                                                    placeholder="gpt-4o"
                                                    value={openaiReasoningModel}
                                                    onChange={(e) => setOpenaiReasoningModel(e.target.value)}
                                                    autoComplete="off"
                                                />
                                            </div>
                                        </div>
                                    </>
                                )}

                                <div className="ai-section-divider">
                                    <h6>{translations.aiquotaguardrails}</h6>
                                    <div className="form-row">
                                        <div className="form-group">
                                            <label htmlFor="ai-monthly-limit">{translations.defaultmonthlyaiqueries}</label>
                                            <input
                                                type="number"
                                                id="ai-monthly-limit"
                                                min="0"
                                                value={defaultMonthlyQueryLimit}
                                                onChange={(e) => setDefaultMonthlyQueryLimit(e.target.value)}
                                            />
                                        </div>
                                        <div className="form-group">
                                            <label htmlFor="ai-daily-tokens">{translations.dailytokencapperowner}</label>
                                            <input
                                                type="number"
                                                id="ai-daily-tokens"
                                                min="0"
                                                value={dailyTokenCapPerOwner}
                                                onChange={(e) => setDailyTokenCapPerOwner(e.target.value)}
                                            />
                                        </div>
                                    </div>
                                    <div className="form-row">
                                        <div className="form-group">
                                            <label htmlFor="ai-max-tokens">{translations.maxtokensperresponse}</label>
                                            <input
                                                type="number"
                                                id="ai-max-tokens"
                                                min="64"
                                                value={maxTokensPerResponse}
                                                onChange={(e) => setMaxTokensPerResponse(e.target.value)}
                                            />
                                        </div>
                                        <div className="form-group">
                                            <label htmlFor="ai-temperature">{translations.aitemperature}</label>
                                            <input
                                                type="number"
                                                id="ai-temperature"
                                                min="0"
                                                max="2"
                                                step="0.1"
                                                value={temperature}
                                                onChange={(e) => setTemperature(e.target.value)}
                                            />
                                        </div>
                                    </div>
                                    <div className="form-row">
                                        <div className="form-group">
                                            <label>{translations.enablenightlyforecastcron}</label>
                                            <CustomSwitch
                                                checked={enableNightlyForecastCron}
                                                onChange={(e) => setEnableNightlyForecastCron(e.target.checked)}
                                            />
                                        </div>
                                        <div className="form-group">
                                            <label htmlFor="ai-cron-hour">{translations.cronhourutc}</label>
                                            <input
                                                type="number"
                                                id="ai-cron-hour"
                                                min="0"
                                                max="23"
                                                value={cronHourUtc}
                                                onChange={(e) => setCronHourUtc(e.target.value)}
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div className="button-group">
                                    <button
                                        type="button"
                                        className="test-btn"
                                        disabled={isTesting || isSaving}
                                        onClick={handleTestConnection}
                                    >
                                        {isTesting ? translations.testing : translations.testconnection}
                                    </button>
                                    <button
                                        type="submit"
                                        className="btn btn-success submit-btn"
                                        disabled={isSaving}
                                    >
                                        {isSaving ? translations.saving : translations.save}
                                    </button>
                                </div>
                            </form>
                        </div>

                        {usageData && (
                            <div className="ai-usage-card">
                                <div className="ai-usage-header">
                                    <h6>{translations.aimeteringsummary}</h6>
                                    <span>{usageData.billingMonth}</span>
                                </div>
                                <div className="ai-usage-kpis">
                                    <div className="kpi-box">
                                        <div className="kpi-label">{translations.totalqueries}</div>
                                        <div className="kpi-value">{usageData.summary?.totalQueries ?? 0}</div>
                                    </div>
                                    <div className="kpi-box">
                                        <div className="kpi-label">{translations.totaltokens}</div>
                                        <div className="kpi-value">{(usageData.summary?.totalTokens ?? 0).toLocaleString()}</div>
                                    </div>
                                    <div className="kpi-box">
                                        <div className="kpi-label">{translations.quotablocked}</div>
                                        <div className="kpi-value">{usageData.summary?.blockedQueries ?? 0}</div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>
        </>
    );
};

export default AiSetting;
