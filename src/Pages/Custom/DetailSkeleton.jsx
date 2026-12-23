import Skeleton from '@mui/material/Skeleton';

/**
 * Reusable detail page skeleton loader matching card-based information views.
 */
const DetailSkeleton = () => {
    return (
        <div className="detail-skeleton-wrapper" style={{ width: '100%', padding: '16px 0' }}>
            {/* Header info block */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '28px' }}>
                <Skeleton animation="wave" variant="circular" width={64} height={64} sx={{ flexShrink: 0 }} />
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', width: '100%', maxWidth: '320px' }}>
                    <Skeleton animation="wave" variant="text" width="80%" height={28} />
                    <Skeleton animation="wave" variant="text" width="50%" height={20} />
                </div>
            </div>

            {/* Grid of detail cards */}
            <div
                style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                    gap: '20px',
                    marginBottom: '28px'
                }}
            >
                {Array.from({ length: 4 }).map((_, idx) => (
                    <div
                        key={idx}
                        style={{
                            padding: '18px',
                            borderRadius: '12px',
                            border: '1px solid var(--border-color, #e5e7eb)',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '10px'
                        }}
                    >
                        <Skeleton animation="wave" variant="text" width="40%" height={18} />
                        <Skeleton animation="wave" variant="text" width="70%" height={24} />
                    </div>
                ))}
            </div>

            {/* Detailed data section */}
            <div
                style={{
                    padding: '22px',
                    borderRadius: '12px',
                    border: '1px solid var(--border-color, #e5e7eb)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '16px'
                }}
            >
                <Skeleton animation="wave" variant="text" width="25%" height={26} />
                <Skeleton animation="wave" variant="rounded" width="100%" height={90} sx={{ borderRadius: '8px' }} />
                <Skeleton animation="wave" variant="rounded" width="100%" height={90} sx={{ borderRadius: '8px' }} />
            </div>
        </div>
    );
};

export default DetailSkeleton;