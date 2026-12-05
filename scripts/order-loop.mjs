#!/usr/bin/env node
// Runs one complete order loop against a running StringBox site and reports
// each step. Start the site first (npm run dev), then: npm run test:orders
//
// Options
//   --base http://localhost:3000   site to test (default)
//   --email you@example.com        customer address for the test orders, so
//                                  you receive the emails when sending is on
//   --keep                         leave the test orders in the database
//   --env .env.production.local    extra env file, e.g. to test the hosted DB
//
// It reads ADMIN_PASSWORD, PROMO_CODES, STRIPE_* and the database settings
// from .env.local (and --env), the same values the site uses.
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { createClient } from '@libsql/client';

const args = process.argv.slice(2);
const opt = (name, fallback) => {
    const i = args.indexOf('--' + name);
    return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : fallback;
};
const flag = (name) => args.includes('--' + name);

function loadEnv(file) {
    if (!fs.existsSync(file)) return {};
    const out = {};
    for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
        const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
        if (!m) continue;
        let v = m[2];
        if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
        out[m[1]] = v;
    }
    return out;
}

const root = process.cwd();
const env = { ...loadEnv(path.join(root, '.env.local')), ...(opt('env') ? loadEnv(path.resolve(opt('env'))) : {}), ...process.env };
const BASE = opt('base', 'http://localhost:3000').replace(/\/$/, '');
const EMAIL = (opt('email', env.TEST_EMAIL || 'order-loop-test@example.com')).toLowerCase();
const KEEP = flag('keep');

// ---------- reporting ----------
const results = [];
let section = '';
const C = process.stdout.isTTY ? { g: '\x1b[32m', r: '\x1b[31m', y: '\x1b[33m', d: '\x1b[2m', b: '\x1b[1m', x: '\x1b[0m' } : { g: '', r: '', y: '', d: '', b: '', x: '' };
function head(name) {
    section = name;
    console.log('\n' + C.b + name + C.x);
}
function check(name, ok, detail) {
    results.push({ section, name, ok });
    console.log('  ' + (ok ? C.g + 'PASS' : C.r + 'FAIL') + C.x + '  ' + name + (detail ? C.d + '  ' + detail + C.x : ''));
    return ok;
}
function skip(name, why) {
    results.push({ section, name, ok: null });
    console.log('  ' + C.y + 'SKIP' + C.x + '  ' + name + C.d + '  ' + why + C.x);
}

// ---------- http ----------
let cookie = '';
async function call(method, url, body, { auth = false, headers = {}, raw } = {}) {
    const res = await fetch(BASE + url, {
        method,
        redirect: 'manual',
        headers: {
            ...(body !== undefined && !raw ? { 'Content-Type': 'application/json' } : {}),
            ...(auth && cookie ? { Cookie: cookie } : {}),
            ...headers,
        },
        body: raw !== undefined ? raw : body !== undefined ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch { /* html */ }
    return { status: res.status, text, json, headers: res.headers };
}
const post = (url, body, o) => call('POST', url, body, o);
const get = (url, o) => call('GET', url, undefined, o);
const tokenOf = (u) => new URL(BASE + u).searchParams.get('t');
const plain = (html) => html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#x27;|&#39;/g, "'").replace(/\s+/g, ' ');

// ---------- database (to read emails and tidy up) ----------
function dbUrl() {
    if (env.DATABASE_URL) return env.DATABASE_URL;
    return 'file:' + (env.STRINGBOX_DB || path.join(root, '.data', 'stringbox.db'));
}
const db = createClient({ url: dbUrl(), authToken: env.DATABASE_AUTH_TOKEN || undefined });
async function emailsFor(ref) {
    const r = await db.execute({ sql: 'SELECT to_addr, subject, delivery FROM outbox WHERE ref = ? ORDER BY id', args: [ref] });
    return r.rows.map((row) => ({ to: row[0], subject: row[1], delivery: row[2] }));
}
const created = [];
let unsubscribedBefore = true; // set false when the test adds the unsubscribe row itself
const sending = Boolean(env.RESEND_API_KEY);
async function expectEmail(ref, before, match, label) {
    const all = await emailsFor(ref);
    const fresh = all.slice(before);
    const hit = fresh.find((m) => match.test(m.subject));
    const want = sending ? 'sent' : 'local only';
    if (!hit) return check(label, false, 'no email matching ' + match + ' (got: ' + (fresh.map((m) => m.subject).join('; ') || 'none') + ')');
    return check(label, hit.delivery === want, '"' + hit.subject + '" to ' + hit.to + ', ' + hit.delivery);
}
const emailCount = async (ref) => (await emailsFor(ref)).length;

// ---------- the loop ----------
const started = Date.now();
const timing = env.PAYMENT_TIMING === 'when-ready' ? 'when-ready' : 'upfront';
const customer = {
    name: 'Loop Test', email: EMAIL, phone: '07000 000000', method: 'post', racquets: 1, tension: 55,
    stringType: 'polyester', pattern: 'standard', racquetModel: 'Test Frame 100',
    addressLine1: '1 Test Lane', city: 'Testford', postcode: 'TE5 7ST', notes: 'Automated order-loop test', agree: true,
};

async function main() {
    console.log(C.b + 'StringBox order-loop test' + C.x);
    console.log(C.d + 'Site ' + BASE + ' | database ' + (env.DATABASE_URL ? 'hosted' : 'local file') + ' | emails ' + (sending ? 'sent through Resend' : 'kept in the local outbox') +
        ' | card ' + (env.STRIPE_SECRET_KEY ? 'Stripe ' + (/^(sk|rk)_live_/.test(env.STRIPE_SECRET_KEY) ? 'LIVE' : 'test') : 'off') + ' | payment ' + timing + C.x);
    if (env.STRIPE_SECRET_KEY && /^(sk|rk)_live_/.test(env.STRIPE_SECRET_KEY)) throw new Error('Refusing to run with a live Stripe key.');
    if (sending && EMAIL.endsWith('@example.com')) console.log(C.y + 'Emails are switched on but the test address is ' + EMAIL + '; pass --email to receive them.' + C.x);

    head('1. Site is up');
    for (const p of ['/', '/stringing', '/track', '/terms', '/privacy']) {
        let r;
        try { r = await get(p); } catch (err) { check(p, false, 'cannot reach ' + BASE + ' (is npm run dev running?)'); throw new Error('Site not reachable'); }
        check('GET ' + p, r.status === 200, String(r.status));
    }
    const avail = await get('/api/availability?racquets=1');
    check('Availability lists working days', Boolean(avail.json && avail.json.days && avail.json.days.length), avail.json ? avail.json.days.length + ' days, turnaround ' + avail.json.turnaround : String(avail.status));

    head('2. Booking form rejects bad input');
    const bad = await post('/api/orders', { name: '', email: 'not-an-email', method: 'post', racquets: 0, tension: 99, stringType: 'nope' });
    check('Empty and invalid fields refused', bad.status === 400 && bad.json && Object.keys(bad.json.fields || {}).length >= 5, Object.keys((bad.json && bad.json.fields) || {}).join(', '));
    const noAgree = await post('/api/orders', { ...customer, agree: false });
    check('Booking without agreeing to the terms refused', noAgree.status === 400 && noAgree.json && noAgree.json.fields && Boolean(noAgree.json.fields.agree), String(noAgree.status));
    const badPromo = await post('/api/promo', { code: 'NOT-A-CODE', stringType: 'polyester', racquets: 1, method: 'post' });
    check('Unknown promo code refused', badPromo.status === 404, String(badPromo.status));
    const firstPromo = String(env.PROMO_CODES || '').split(',').map((s) => s.trim()).find((s) => s && !/:\d{4}-\d{2}-\d{2}$/.test(s));
    if (firstPromo) {
        const code = firstPromo.split(':')[0];
        const ok = await post('/api/promo', { code, stringType: 'polyester', racquets: 1, method: 'post' });
        check('Promo ' + code + ' accepted', ok.status === 200 && ok.json && ok.json.discountPence > 0, ok.json ? 'saves ' + ok.json.discountPence + 'p' : String(ok.status));
    } else skip('Promo code accepted', 'no PROMO_CODES set');

    head('3. Customer books a postal restring');
    const made = await post('/api/orders', customer);
    if (!check('Order created', made.status === 201 && made.json && made.json.ref, made.json ? made.json.ref : made.text.slice(0, 120))) throw new Error('Cannot continue without an order');
    const ref = made.json.ref;
    const link = made.json.url;
    created.push(ref);
    const page = await get(link);
    check('Private tracking page opens', page.status === 200 && plain(page.text).includes(ref), String(page.status));
    check('Tracking page refuses a wrong token', (await get('/order/' + ref + '?t=' + 'x'.repeat(32))).status === 404);
    const slip = await get('/slip/' + ref + '?t=' + tokenOf(link));
    check('Booking slip opens with a QR code to the order board', slip.status === 200 && plain(slip.text).includes(ref) && slip.text.includes('<svg') && page.text.includes('/slip/' + ref), String(slip.status));
    check('Booking slip refuses a wrong token', (await get('/slip/' + ref + '?t=' + 'x'.repeat(32))).status === 404);
    const found = await post('/api/orders/find', { ref, email: EMAIL });
    check('Track-my-order finds it by reference and email', found.status === 200, String(found.status));
    check('Track-my-order refuses the wrong email', (await post('/api/orders/find', { ref, email: 'someone-else@example.com' })).status === 404);
    await expectEmail(ref, 0, /booking/i, 'Customer booking email');
    const ownerMail = (await emailsFor(ref)).find((m) => /^New booking/.test(m.subject));
    check('Owner new-booking email', Boolean(ownerMail) && ownerMail.delivery === (sending ? 'sent' : 'local only'), ownerMail ? 'to ' + ownerMail.to + ', ' + ownerMail.delivery : 'missing');

    head('4. Owner signs in to the order board');
    if (!env.ADMIN_PASSWORD) throw new Error('ADMIN_PASSWORD is not set in .env.local');
    check('Order changes need a sign-in', (await post('/api/admin/orders/' + ref, { action: 'advance' })).status === 401);
    check('Wrong password refused', (await post('/api/admin/login', { password: 'wrong-' + crypto.randomBytes(4).toString('hex') })).status === 401);
    const login = await post('/api/admin/login', { password: env.ADMIN_PASSWORD });
    cookie = (login.headers.get('set-cookie') || '').split(';')[0];
    if (!check('Correct password signs in', login.status === 200 && cookie.startsWith('sb_admin='), String(login.status))) throw new Error('Cannot sign in');
    check('Order board opens', (await get('/admin', { auth: true })).status === 200);

    const act = async (body) => post('/api/admin/orders/' + ref, body, { auth: true });

    head('5. Racquet arrives');
    let n = await emailCount(ref);
    const recv = await act({ action: 'advance' });
    check('Marked received', recv.status === 200 && recv.json.status === 'received', JSON.stringify(recv.json));
    await expectEmail(ref, n, /have your racquet/i, 'Customer arrival email');
    const sched = await db.execute({ sql: 'SELECT scheduled_date FROM orders WHERE ref = ?', args: [ref] });
    check('Given a stringing day', Boolean(sched.rows[0] && sched.rows[0][0]), sched.rows[0] && sched.rows[0][0]);

    head('6. Payment');
    if (timing === 'upfront') {
        const blocked = await act({ action: 'advance' });
        check('Cannot string before payment', blocked.status === 400, blocked.json && blocked.json.error);
    }
    if (env.STRIPE_SECRET_KEY) {
        const co = await post('/api/orders/' + ref + '/checkout', { t: tokenOf(link) });
        check('Stripe checkout page created', co.status === 200 && /^https:\/\/checkout\.stripe\.com\//.test((co.json || {}).url || ''), co.json && co.json.url ? 'checkout.stripe.com' : co.text.slice(0, 120));
        check('Checkout refuses a wrong token', (await post('/api/orders/' + ref + '/checkout', { t: 'x'.repeat(32) })).status === 404);
    } else skip('Stripe checkout page created', 'no STRIPE_SECRET_KEY');

    if (env.STRIPE_SECRET_KEY && env.STRIPE_WEBHOOK_SECRET) {
        const { default: Stripe } = await import('stripe');
        const stripe = new Stripe(env.STRIPE_SECRET_KEY);
        const order = (await db.execute({ sql: 'SELECT total_pence FROM orders WHERE ref = ?', args: [ref] })).rows[0];
        const total = Number(order[0]);
        const event = (amount) => JSON.stringify({
            id: 'evt_looptest_' + crypto.randomBytes(6).toString('hex'), object: 'event', type: 'checkout.session.completed',
            data: { object: { id: 'cs_test_looptest', object: 'checkout.session', payment_status: 'paid', currency: 'gbp', amount_total: amount, metadata: { ref } } },
        });
        const send = (payload, secret) => post('/api/stripe/webhook', undefined, {
            raw: payload,
            headers: { 'Content-Type': 'application/json', 'Stripe-Signature': stripe.webhooks.generateTestHeaderString({ payload, secret }) },
        });
        const forged = await send(event(total), 'whsec_wrong');
        check('Webhook with a forged signature refused', forged.status === 400, String(forged.status));
        await send(event(total - 1), env.STRIPE_WEBHOOK_SECRET);
        const still = (await db.execute({ sql: 'SELECT paid_at FROM orders WHERE ref = ?', args: [ref] })).rows[0][0];
        check('Payment for the wrong amount ignored', !still);
        n = await emailCount(ref);
        const good = await send(event(total), env.STRIPE_WEBHOOK_SECRET);
        const paid = (await db.execute({ sql: 'SELECT paid_at, paid_via FROM orders WHERE ref = ?', args: [ref] })).rows[0];
        check('Card payment from Stripe marks it paid', good.status === 200 && Boolean(paid[0]) && paid[1] === 'card', paid[1] || 'not paid');
        await expectEmail(ref, n, /payment received/i, 'Customer payment email');
        const again = await send(event(total), env.STRIPE_WEBHOOK_SECRET);
        check('Repeated Stripe message handled once', again.status === 200 && (await emailCount(ref)) === n + 1);
    } else {
        skip('Simulated Stripe payment', env.STRIPE_SECRET_KEY ? 'no STRIPE_WEBHOOK_SECRET' : 'no STRIPE_SECRET_KEY');
        n = await emailCount(ref);
        const paid = await act({ action: 'paid' });
        check('Owner marks it paid (bank transfer)', paid.status === 200 && paid.json.paid, JSON.stringify(paid.json));
        await expectEmail(ref, n, /payment received/i, 'Customer payment email');
    }
    const twice = await act({ action: 'paid' });
    check('Cannot be paid twice', twice.status === 400, twice.json && twice.json.error);

    head('7. Strung and posted back');
    n = await emailCount(ref);
    const strung = await act({ action: 'advance' });
    check('Marked strung', strung.status === 200 && strung.json.status === 'strung', JSON.stringify(strung.json));
    await expectEmail(ref, n, /ready/i, 'Customer ready email');
    n = await emailCount(ref);
    const back = await act({ action: 'advance', courier: 'Royal Mail', trackingNumber: 'LT123456789GB' });
    check('Marked returned with tracking', back.status === 200 && back.json.status === 'returned', JSON.stringify(back.json));
    await expectEmail(ref, n, /on its way/i, 'Customer dispatch email');
    const finalPage = plain((await get(link)).text);
    check('Tracking page shows it returned with the tracking number', /Returned/.test(finalPage) && finalPage.includes('LT123456789GB'));
    check('Cannot move past returned', (await act({ action: 'advance' })).status === 400);

    head('8. Drop-off booking, reschedule and cancel');
    const days = (avail.json && avail.json.days) || [];
    const day = days.find((d) => !d.full);
    if (day) {
        const drop = await post('/api/orders', { ...customer, method: 'dropoff', dropoffDate: day.date, addressLine1: '', city: '', postcode: '' });
        if (check('Drop-off order for ' + day.date, drop.status === 201, drop.json && (drop.json.ref || JSON.stringify(drop.json.fields)))) {
            const dref = drop.json.ref;
            created.push(dref);
            const later = days[days.length - 1].date;
            const moved = await post('/api/admin/orders/' + dref, { action: 'reschedule', date: later }, { auth: true });
            const row = (await db.execute({ sql: 'SELECT scheduled_date FROM orders WHERE ref = ?', args: [dref] })).rows[0];
            check('Owner moves it to ' + later, moved.status === 200 && row[0] === later, row[0]);
            if (env.CALENDAR_KEY) {
                const ics = await get('/api/calendar.ics?key=' + encodeURIComponent(env.CALENDAR_KEY));
                check('Google Calendar feed lists it', ics.status === 200 && ics.text.includes(dref) && ics.text.includes('DTSTART;VALUE=DATE:' + later.replace(/-/g, '')));
                check('Calendar feed refuses a wrong key', (await get('/api/calendar.ics?key=wrong')).status === 404);
            } else skip('Google Calendar feed', 'no CALENDAR_KEY');
            n = await emailCount(dref);
            const cancel = await post('/api/admin/orders/' + dref, { action: 'cancel' }, { auth: true });
            check('Owner cancels it', cancel.status === 200 && cancel.json.status === 'cancelled');
            await expectEmail(dref, n, /cancelled/i, 'Customer cancellation email');
        }
    } else skip('Drop-off booking', 'no working day with room');

    head('9. Restring reminder and unsubscribe');
    const fan = await post('/api/orders', { ...customer, marketing: true });
    if (!check('Order with the marketing box ticked', fan.status === 201, fan.json && (fan.json.ref || JSON.stringify(fan.json.fields)))) return;
    const mref = fan.json.ref;
    const mtoken = tokenOf(fan.json.url);
    created.push(mref);
    const optIn = (await db.execute({ sql: 'SELECT marketing_opt_in FROM orders WHERE ref = ?', args: [mref] })).rows[0][0];
    check('Opt-in stored', Number(optIn) === 1);
    // Take it through to returned: paid by hand, then received, strung and posted back.
    const steps = [{ action: 'paid' }, {}, {}, { courier: 'Royal Mail', trackingNumber: 'LT000000000GB' }];
    let through = true;
    for (const s of steps) through = through && (await post('/api/admin/orders/' + mref, s, { auth: true })).status === 200;
    if (!check('Taken through to returned', through)) return;
    const reminderDays = Number.parseInt(env.RESTRING_REMINDER_DAYS, 10) > 0 ? Number.parseInt(env.RESTRING_REMINDER_DAYS, 10) : 90;
    const cron = (q) => post('/api/cron/reminders' + q, undefined, { auth: true });
    let due = await cron('?ref=' + mref);
    check('No reminder before it is due', due.status === 200 && due.json.sent.length === 0, JSON.stringify(due.json));
    // Pretend it went back reminderDays + 1 days ago.
    await db.execute({ sql: "UPDATE events SET at = ? WHERE ref = ? AND status = 'returned'", args: [new Date(Date.now() - (reminderDays + 1) * 86400000).toISOString(), mref] });
    check('Reminder run refuses a stranger', (await post('/api/cron/reminders')).status === 401);
    n = await emailCount(mref);
    due = await cron('?ref=' + mref);
    check('Reminder sent when due', due.status === 200 && due.json.sent.includes(mref), JSON.stringify(due.json));
    await expectEmail(mref, n, /^Time for a restring/, 'Customer reminder email');
    due = await cron('?ref=' + mref);
    check('Reminder is sent only once', due.status === 200 && due.json.sent.length === 0, JSON.stringify(due.json));
    const csv = await get('/api/admin/mailing-list.csv', { auth: true });
    check('Mailing list includes the customer', csv.status === 200 && csv.text.includes(EMAIL));
    check('Mailing list needs a sign-in', (await get('/api/admin/mailing-list.csv')).status === 401);
    const unsubPage = await get('/unsubscribe?ref=' + mref + '&t=' + mtoken);
    check('Unsubscribe page asks first', unsubPage.status === 200 && /Stop restring reminders/.test(plain(unsubPage.text)));
    check('Unsubscribe refuses a wrong token', (await post('/api/unsubscribe?ref=' + mref + '&t=wrong')).status === 404);
    unsubscribedBefore = Boolean((await db.execute({ sql: 'SELECT 1 FROM unsubscribed WHERE email = ?', args: [EMAIL] })).rows.length);
    const one = await call('POST', '/api/unsubscribe?ref=' + mref + '&t=' + mtoken, undefined, {
        raw: 'List-Unsubscribe=One-Click', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    });
    check('One-click unsubscribe works', one.status === 200);
    const csv2 = await get('/api/admin/mailing-list.csv', { auth: true });
    check('Unsubscribed customer left off the mailing list', csv2.status === 200 && !csv2.text.includes(EMAIL));
}

let crashed = null;
try {
    await main();
} catch (err) {
    crashed = err;
} finally {
    if (created.length && !KEEP) {
        if (!unsubscribedBefore) await db.execute({ sql: 'DELETE FROM unsubscribed WHERE email = ?', args: [EMAIL] });
        for (const ref of created) {
            await db.batch([
                { sql: 'DELETE FROM outbox WHERE ref = ?', args: [ref] },
                { sql: 'DELETE FROM events WHERE ref = ?', args: [ref] },
                { sql: 'DELETE FROM orders WHERE ref = ?', args: [ref] },
            ], 'write');
        }
    }
    db.close();
}

const passed = results.filter((r) => r.ok === true).length;
const failed = results.filter((r) => r.ok === false);
const skipped = results.filter((r) => r.ok === null).length;
console.log('\n' + C.b + (failed.length || crashed ? C.r + 'FAILED' : C.g + 'ALL PASSED') + C.x + '  ' + passed + ' passed, ' + failed.length + ' failed, ' + skipped + ' skipped in ' + ((Date.now() - started) / 1000).toFixed(1) + 's');
if (crashed) console.log(C.r + 'Stopped early: ' + crashed.message + C.x);
for (const f of failed) console.log(C.r + '  - ' + f.section + ': ' + f.name + C.x);
console.log(C.d + (created.length ? (KEEP ? 'Kept test orders: ' + created.join(', ') : 'Removed test orders ' + created.join(', ')) : 'No orders created') + C.x);
process.exit(failed.length || crashed ? 1 : 0);
