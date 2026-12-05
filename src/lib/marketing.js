import crypto from 'crypto';
import { getDb } from './db';
import { getOrder } from './orders';
import { reminderEmail, sendEmail, unsubscribeUrl } from './email';

// How long after an order is returned the restring reminder goes out.
export function reminderDays() {
    const n = Number.parseInt(process.env.RESTRING_REMINDER_DAYS, 10);
    return n > 0 ? n : 90;
}

// Reminders more than this many days overdue are skipped (for example after the
// feature is first switched on), so nobody gets a reminder about a year-old order.
const GRACE_DAYS = 60;

// Returned orders whose reminder is due: the customer opted in, has not
// unsubscribed, has not booked again since, and has not had this reminder yet.
export async function dueReminders({ ref, now = new Date() } = {}) {
    const day = 24 * 60 * 60 * 1000;
    const dueBy = new Date(now.getTime() - reminderDays() * day).toISOString();
    const tooOld = new Date(now.getTime() - (reminderDays() + GRACE_DAYS) * day).toISOString();
    const rows = await getDb().prepare(
        'SELECT o.ref FROM orders o' +
        " WHERE o.status = 'returned' AND o.marketing_opt_in = 1 AND o.reminder_sent_at IS NULL" +
        " AND (SELECT MAX(e.at) FROM events e WHERE e.ref = o.ref AND e.status = 'returned') BETWEEN ? AND ?" +
        ' AND NOT EXISTS (SELECT 1 FROM unsubscribed u WHERE u.email = o.email)' +
        " AND NOT EXISTS (SELECT 1 FROM orders later WHERE later.email = o.email AND later.created_at > o.created_at AND later.status != 'cancelled')" +
        (ref ? ' AND o.ref = ?' : '') +
        ' ORDER BY o.ref'
    ).all(...[tooOld, dueBy, ...(ref ? [String(ref).toUpperCase()] : [])]);
    return rows.map((r) => r.ref);
}

// Sends every due reminder once. Each order is claimed before its email goes,
// so two runs at the same time cannot both send it.
export async function sendDueReminders(base, { ref } = {}) {
    const db = getDb();
    const sent = [];
    for (const due of await dueReminders({ ref })) {
        const claim = await db.prepare('UPDATE orders SET reminder_sent_at = ? WHERE ref = ? AND reminder_sent_at IS NULL')
            .run(new Date().toISOString(), due);
        if (!claim.changes) continue;
        const order = await getOrder(due);
        const mail = reminderEmail(order, base);
        await sendEmail({ to: order.email, ...mail, ref: order.ref });
        sent.push(order.ref);
    }
    return sent;
}

function sameToken(a, b) {
    const x = crypto.createHash('sha256').update(String(a)).digest();
    const y = crypto.createHash('sha256').update(String(b)).digest();
    return crypto.timingSafeEqual(x, y);
}

// The order behind an unsubscribe link, or null when the ref or token is wrong.
export async function orderForLink(ref, token) {
    if (!ref || !token) return null;
    const order = await getOrder(String(ref));
    return order && sameToken(token, order.token) ? order : null;
}

export async function unsubscribe(email) {
    await getDb().prepare('INSERT OR IGNORE INTO unsubscribed (email, at) VALUES (?, ?)').run(email, new Date().toISOString());
}

export async function isUnsubscribed(email) {
    return Boolean(await getDb().prepare('SELECT 1 AS found FROM unsubscribed WHERE email = ?').get(email));
}

// Customers who can be emailed: judged by their latest order, which must have
// the box ticked, and not unsubscribed since.
export async function mailingList(base) {
    const rows = await getDb().prepare(
        'SELECT o.* FROM orders o' +
        ' WHERE o.marketing_opt_in = 1' +
        ' AND o.created_at = (SELECT MAX(x.created_at) FROM orders x WHERE x.email = o.email)' +
        ' AND NOT EXISTS (SELECT 1 FROM unsubscribed u WHERE u.email = o.email)' +
        ' ORDER BY o.created_at DESC'
    ).all();
    return rows.map((o) => ({
        name: o.name, email: o.email, lastOrder: o.ref, lastOrderDate: o.created_at.slice(0, 10),
        unsubscribeLink: unsubscribeUrl(base, o),
    }));
}

// A spreadsheet cell that cannot run as a formula.
export function csvCell(value) {
    let s = String(value == null ? '' : value);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
}
