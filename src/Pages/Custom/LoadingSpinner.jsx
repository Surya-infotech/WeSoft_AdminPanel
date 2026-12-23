import CircularProgress from '@mui/material/CircularProgress';
import TableSkeleton from './TableSkeleton';
import FormSkeleton from './FormSkeleton';
import DetailSkeleton from './DetailSkeleton';
import PageSkeleton from './PageSkeleton';
import DashboardSkeleton from './DashboardSkeleton';
import '../../Scss/Custom/loadingspinner.scss';

/**
 * Universal loading component supporting:
 * - 'dashboard': Metric KPI cards + charts + recent lists skeleton
 * - 'page' (default for Suspense route-level transitions): Full layout card with heading, search toolbar & table skeleton
 * - 'table': Table rows skeleton (for components already inside a page card)
 * - 'form': Form input grid skeleton
 * - 'detail': Detail cards skeleton
 * - 'spinner': CircularProgress spinner fallback
 */
const LoadingSpinner = ({
    type = 'page',
    columns = 5,
    rows = 7,
    hasAvatar = false,
    hasFilter = true,
    hasAction = true,
    fields = 6,
    size = 40
}) => {
    if (type === 'dashboard') {
        return <DashboardSkeleton />;
    }
    if (type === 'page') {
        return (
            <PageSkeleton
                columns={columns}
                rows={rows}
                hasAvatar={hasAvatar}
                hasFilter={hasFilter}
                hasAction={hasAction}
                fields={fields}
            />
        );
    }

    if (type === 'table' || type === 'skeleton') {
        return <TableSkeleton columns={columns} rows={rows} hasAvatar={hasAvatar} />;
    }

    if (type === 'form') {
        return <FormSkeleton fields={fields} />;
    }

    if (type === 'detail') {
        return <DetailSkeleton />;
    }

    if (type === 'spinner') {
        return (
            <div className="loading-spinner">
                <CircularProgress size={size} />
            </div>
        );
    }

    return (
        <PageSkeleton
            columns={columns}
            rows={rows}
            hasAvatar={hasAvatar}
            hasFilter={hasFilter}
            hasAction={hasAction}
            fields={fields}
        />
    );
};

export default LoadingSpinner;