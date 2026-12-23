import Skeleton from '@mui/material/Skeleton';
import '../../Scss/Home/Dashboard/dashboard.scss';

/**
 * Dedicated Dashboard Skeleton loader matching:
 * - 5 KPI Summary metric cards at the top
 * - Row 1: Monthly Revenue Area Chart (2fr) + Recently Added Owners (1fr)
 * - Row 2: Recently Added Businesses (1fr) + Monthly Subscriptions Bar Chart (2fr)
 */
const DashboardSkeleton = () => {
    return (
        <div className="dashboard-container dashboard-skeleton">
            {/* KPI Summary Cards Skeleton (5 cards) */}
            <div className="kpi-summary-cards">
                {Array.from({ length: 5 }).map((_, idx) => (
                    <div key={idx} className="kpi-card" style={{ cursor: 'default' }}>
                        <div className="kpi-info" style={{ width: '100%' }}>
                            <Skeleton animation="wave" variant="text" width="55%" height={16} />
                            <Skeleton animation="wave" variant="text" width="80%" height={28} sx={{ my: 0.5 }} />
                            <Skeleton animation="wave" variant="rounded" width="40%" height={16} sx={{ borderRadius: '4px' }} />
                        </div>
                        <Skeleton
                            animation="wave"
                            variant="rounded"
                            width={40}
                            height={40}
                            sx={{ borderRadius: '9px', flexShrink: 0 }}
                        />
                    </div>
                ))}
            </div>

            {/* SaaS Metrics Section Skeleton (6 metric cards) */}
            <div className="saas-metrics-section">
                <div style={{ marginBottom: '16px', marginLeft: '2px' }}>
                    <Skeleton animation="wave" variant="text" width={280} height={28} />
                </div>
                <div className="saas-metrics-grid">
                    {Array.from({ length: 6 }).map((_, idx) => (
                        <div key={idx} className="saas-metric-card" style={{ cursor: 'default' }}>
                            <div className="saas-card-top">
                                <Skeleton animation="wave" variant="text" width="50%" height={14} />
                                <Skeleton animation="wave" variant="circular" width={18} height={18} />
                            </div>
                            <div className="saas-card-value">
                                <Skeleton animation="wave" variant="text" width="70%" height={26} />
                            </div>
                            <div className="saas-card-sub" style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                                <Skeleton animation="wave" variant="rounded" width={55} height={16} sx={{ borderRadius: '4px' }} />
                                <Skeleton animation="wave" variant="text" width="50%" height={14} />
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Row 1: Area Chart (Left 2fr) + Recent Owners (Right 1fr) */}
            <div className="dashboard-row row-1">
                {/* Area Chart Skeleton Card */}
                <div className="chart-container monthly-revenue-chart">
                    <div style={{ padding: '8px 0 16px 8px' }}>
                        <Skeleton animation="wave" variant="text" width={200} height={26} />
                    </div>
                    {/* Simulated chart canvas */}
                    <div style={{ height: '340px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '8px 12px' }}>
                        <div style={{ display: 'flex', width: '100%', height: '82%', alignItems: 'flex-end' }}>
                            <Skeleton
                                animation="wave"
                                variant="rounded"
                                width="100%"
                                height="100%"
                                sx={{ borderRadius: '10px' }}
                            />
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', paddingTop: '10px' }}>
                            {Array.from({ length: 12 }).map((_, i) => (
                                <Skeleton key={i} animation="wave" variant="text" width="6%" height={16} />
                            ))}
                        </div>
                    </div>
                </div>

                {/* Recently Added Owners Skeleton */}
                <div className="recently-added-container">
                    <div style={{ padding: '0 0 14px 4px' }}>
                        <Skeleton animation="wave" variant="text" width={160} height={26} />
                    </div>
                    <div className="owners-list" style={{ overflow: 'hidden' }}>
                        {Array.from({ length: 4 }).map((_, idx) => (
                            <div key={idx} className="owner-item-card" style={{ padding: '12px 14px' }}>
                                <div className="owner-content" style={{ display: 'flex', alignItems: 'center', gap: '12px', width: '100%' }}>
                                    <Skeleton animation="wave" variant="circular" width={44} height={44} sx={{ flexShrink: 0 }} />
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', width: '100%' }}>
                                        <Skeleton animation="wave" variant="text" width="65%" height={20} />
                                        <Skeleton animation="wave" variant="text" width="85%" height={16} />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Row 2: Recent Businesses (Left 1fr) + Bar Chart (Right 2fr) */}
            <div className="dashboard-row row-2">
                {/* Recently Added Businesses Skeleton */}
                <div className="recently-added-container">
                    <div style={{ padding: '0 0 14px 4px' }}>
                        <Skeleton animation="wave" variant="text" width={170} height={26} />
                    </div>
                    <div className="businesses-list" style={{ overflow: 'hidden' }}>
                        {Array.from({ length: 4 }).map((_, idx) => (
                            <div key={idx} className="business-item-card" style={{ padding: '12px 14px' }}>
                                <div className="business-content" style={{ display: 'flex', alignItems: 'center', gap: '12px', width: '100%' }}>
                                    <Skeleton animation="wave" variant="circular" width={44} height={44} sx={{ flexShrink: 0 }} />
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', width: '100%' }}>
                                        <Skeleton animation="wave" variant="text" width="65%" height={20} />
                                        <Skeleton animation="wave" variant="text" width="85%" height={16} />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Bar Chart Skeleton Card */}
                <div className="chart-container monthly-order-chart">
                    <div style={{ padding: '8px 0 16px 8px' }}>
                        <Skeleton animation="wave" variant="text" width={210} height={26} />
                    </div>
                    {/* Simulated staggered bar chart */}
                    <div style={{ height: '340px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '8px 12px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', height: '82%', gap: '14px', padding: '0 6px' }}>
                            {[35, 60, 28, 80, 52, 92, 68, 44, 78, 58, 72, 48].map((h, i) => (
                                <Skeleton
                                    key={i}
                                    animation="wave"
                                    variant="rounded"
                                    width="6%"
                                    height={`${h}%`}
                                    sx={{ borderRadius: '6px' }}
                                />
                            ))}
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', paddingTop: '10px' }}>
                            {Array.from({ length: 12 }).map((_, i) => (
                                <Skeleton key={i} animation="wave" variant="text" width="6%" height={16} />
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DashboardSkeleton;