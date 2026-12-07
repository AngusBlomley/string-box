import { getDb } from './db';
import { awayUntil } from './away';

// How much stringing fits in a day. Counted in racquets, so a three-racquet
// order takes three places. Both values come from the environment.
export function scheduleSettings() {
    const capacity = Number.parseInt(process.env.DAILY_CAPACITY, 10);
    const days = String(process.env.WORK_DAYS || '1,2,3,4,5').split(',').map((d) => Number.parseInt(d, 10)).filter((d) => d >= 0 && d <= 6);
    return { capacity: capacity > 0 ? capacity : 6, workDays: days.length ? days : [1, 2, 3, 4, 5] };
}

// Dates are plain YYYY-MM-DD strings in UK time.
export function today() {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London' }).format(new Date());
}

export function addDays(iso, n) {
    const d = new Date(iso + 'T12:00:00Z');
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
}

export function isDate(value) {
    return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(new Date(value + 'T12:00:00Z').getTime());
}

function isWorkDay(iso, workDays) {
    return workDays.includes(new Date(iso + 'T12:00:00Z').getUTCDay());
}

// Racquets already booked onto each day.
export async function loads() {
    const rows = await getDb().prepare(
        "SELECT scheduled_date AS d, SUM(racquets) AS n FROM orders WHERE scheduled_date IS NOT NULL AND status != 'cancelled' GROUP BY scheduled_date"
    ).all();
    const map = {};
    for (const row of rows) map[row.d] = Number(row.n);
    return map;
}

// The next working days with how full each one is.
export async function upcomingDays(count, from) {
    const { capacity, workDays } = scheduleSettings();
    const used = await loads();
    const out = [];
    let day = from || today();
    // Nothing is strung while the owner is away.
    const back = awayUntil(today());
    if (back && day < back) day = back;
    for (let guard = 0; out.length < count && guard < 400; guard++) {
        if (isWorkDay(day, workDays)) out.push({ date: day, used: used[day] || 0, capacity, free: Math.max(0, capacity - (used[day] || 0)) });
        day = addDays(day, 1);
    }
    return out;
}

function fits(day, racquets) {
    // An order bigger than a whole day still needs a home: give it an empty day.
    return day.free >= racquets || (racquets > day.capacity && day.used === 0);
}

export async function earliestDay(racquets, from) {
    const day = (await upcomingDays(120, from)).find((d) => fits(d, racquets));
    return day ? day.date : null;
}

export async function dayHasRoom(date, racquets) {
    const { workDays } = scheduleSettings();
    const back = awayUntil(today());
    if (!isDate(date) || date < today() || (back && date < back) || !isWorkDay(date, workDays)) return false;
    const day = (await upcomingDays(1, date))[0];
    return Boolean(day) && day.date === date && fits(day, racquets);
}

// Working days until a racquet arriving today would be strung (1 = the first free working day).
export async function turnaroundDays(racquets) {
    const days = await upcomingDays(120);
    const index = days.findIndex((d) => fits(d, racquets));
    return index < 0 ? null : index + 1;
}
