import { STATUS_LABELS } from '@/lib/pricing';

export const inputClass = 'border mt-1 block w-full px-3 py-2 text-base border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-midnight-blue';
export const labelClass = 'block text-sm font-medium text-gray-700';
export const buttonClass = 'px-5 py-3 bg-midnight-blue text-white font-bold rounded-md hover:opacity-90 disabled:opacity-50';

export function formatDate(iso) {
    if (!iso) return '';
    return new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' });
}

// 'Thu 4 Dec' from a YYYY-MM-DD date.
export function formatDay(iso) {
    if (!iso) return '';
    return new Date(iso + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
}

export function StatusPill({ status }) {
    const colour = status === 'cancelled' ? 'bg-gray-200 text-gray-700'
        : status === 'returned' ? 'bg-grass-green text-white'
        : 'bg-midnight-blue text-white';
    return <span className={'inline-block text-xs font-bold uppercase tracking-wide px-3 py-1 rounded-full ' + colour}>{STATUS_LABELS[status] || status}</span>;
}

export function PaidPill({ paid }) {
    return (
        <span className={'inline-block text-xs font-bold uppercase tracking-wide px-3 py-1 rounded-full ' + (paid ? 'bg-grass-green text-white' : 'bg-clay-red text-white')}>
            {paid ? 'Paid' : 'Unpaid'}
        </span>
    );
}

export function Field({ id, label, error, children }) {
    return (
        <div>
            <label htmlFor={id} className={labelClass}>{label}</label>
            {children}
            {error && <p className="text-sm text-clay-red mt-1" role="alert">{error}</p>}
        </div>
    );
}
