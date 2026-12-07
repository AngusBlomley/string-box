// "Away" mode: set NEXT_PUBLIC_AWAY_UNTIL=YYYY-MM-DD (the first day back) while the
// owner is away. Bookings stay open, but drop-off days start on that date, posting
// customers are asked not to post too early, and every page shows a notice.
// It is inlined at build time (NEXT_PUBLIC_), so changing it needs a rebuild; it
// switches itself off on the day itself, with no deploy needed.
// Kept free of server imports so the notice can use it in the browser.

const RAW = process.env.NEXT_PUBLIC_AWAY_UNTIL || '';
const UNTIL = /^\d{4}-\d{2}-\d{2}$/.test(RAW) ? RAW : null;

export function londonToday() {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London' }).format(new Date());
}

// The first day back, or null when not away (unset, or that day has come).
export function awayUntil(now = londonToday()) {
    return UNTIL && now < UNTIL ? UNTIL : null;
}

function shift(iso, days) {
    const d = new Date(iso + 'T12:00:00Z');
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().slice(0, 10);
}

// The earliest day a posted racquet should be sent, so it arrives around the day back.
export function postFrom(until) {
    return shift(until, -3);
}

// 'Thursday 5 February'
export function longDay(iso) {
    return new Date(iso + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
}
