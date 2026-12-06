import crypto from 'crypto';
import { getDb } from './db';
import { paymentTiming } from './business';
import { applyPromo, normaliseCode } from './promos';
import { dayHasRoom, earliestDay, isDate, today } from './schedule';
import { STRINGS, PATTERNS, STATUSES, MAX_RACQUETS, MIN_TENSION, MAX_TENSION, quote } from './pricing';
import { HEARD_FROM } from './heardFrom';

const REF_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
export const COURIERS = ['Royal Mail', 'Evri', 'DPD', 'Parcelforce', 'Other'];

export class ValidationError extends Error {
    constructor(fields) {
        super('Invalid order');
        this.fields = fields;
    }
}

function clean(value, max) {
    return String(value == null ? '' : value).trim().slice(0, max);
}

function newRef() {
    const bytes = crypto.randomBytes(5);
    let out = 'SB-';
    for (let i = 0; i < 5; i++) out += REF_ALPHABET[bytes[i] % REF_ALPHABET.length];
    return out;
}

export function normaliseRef(ref) {
    return clean(ref, 12).toUpperCase().replace(/\s+/g, '');
}

export async function createOrder(input) {
    const errors = {};
    const name = clean(input.name, 100);
    const email = clean(input.email, 200).toLowerCase();
    const phone = clean(input.phone, 30);
    const method = input.method === 'post' ? 'post' : input.method === 'dropoff' ? 'dropoff' : '';
    const racquets = Number.parseInt(input.racquets, 10);
    const tension = Number.parseInt(input.tension, 10);
    const stringType = clean(input.stringType, 30);
    const pattern = clean(input.pattern, 30) || 'standard';
    // Optional and separate from the terms: restring reminders and the occasional offer.
    const marketing = input.marketing === true || input.marketing === 'true' || input.marketing === 'on';
    // Optional: how they found us. Anything not on the list is dropped.
    const heardFrom = HEARD_FROM.some((h) => h.id === input.heardFrom) ? input.heardFrom : null;
    const address = {
        line1: clean(input.addressLine1, 120),
        line2: clean(input.addressLine2, 120),
        city: clean(input.city, 80),
        postcode: clean(input.postcode, 12).toUpperCase(),
    };

    if (!name) errors.name = 'Enter your name.';
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) errors.email = 'Enter a valid email address.';
    if (!method) errors.method = 'Choose post or drop-off.';
    if (!(racquets >= 1 && racquets <= MAX_RACQUETS)) errors.racquets = 'Choose between 1 and ' + MAX_RACQUETS + ' racquets.';
    if (!(tension >= MIN_TENSION && tension <= MAX_TENSION)) errors.tension = 'Tension must be between ' + MIN_TENSION + ' and ' + MAX_TENSION + ' lbs.';
    if (!STRINGS.some((s) => s.id === stringType)) errors.stringType = 'Choose a string.';
    if (!PATTERNS.some((p) => p.id === pattern)) errors.pattern = 'Choose a pattern.';
    // Consent to the terms and to work starting inside the 14-day cancellation period.
    if (input.agree !== true && input.agree !== 'true' && input.agree !== 'on') errors.agree = 'Please tick to agree to the terms before booking.';
    if (method === 'post') {
        if (!address.line1) errors.addressLine1 = 'Enter the address to send your racquet back to.';
        if (!address.city) errors.city = 'Enter your town or city.';
        if (!address.postcode) errors.postcode = 'Enter your postcode.';
    }
    // The price is always worked out here, never taken from the browser.
    const price = quote(stringType, racquets, method);
    let promo = null;
    if (normaliseCode(input.promoCode) && price) {
        promo = applyPromo(input.promoCode, price.stringPence - price.multiDiscountPence);
        if (!promo) errors.promoCode = 'That code is not valid.';
    }
    // Drop-off customers reserve a day; posted racquets are scheduled when they arrive.
    const dropoffDate = method === 'dropoff' ? clean(input.dropoffDate, 10) : '';
    if (method === 'dropoff' && racquets >= 1 && !await dayHasRoom(dropoffDate, racquets)) {
        errors.dropoffDate = isDate(dropoffDate) ? 'That day is full or unavailable. Please choose another.' : 'Choose a day to drop your racquet off.';
    }
    if (Object.keys(errors).length) throw new ValidationError(errors);
    const discountPence = promo ? promo.discountPence : 0;
    const db = getDb();
    const now = new Date().toISOString();
    const token = crypto.randomBytes(16).toString('hex');
    let ref = newRef();
    while (await db.prepare('SELECT 1 AS found FROM orders WHERE ref = ?').get(ref)) ref = newRef();

    await db.prepare(
        'INSERT INTO orders (ref, token, status, created_at, updated_at, name, email, phone, method,' +
        ' address_line1, address_line2, city, postcode, racquets, racquet_model, string_type, tension,' +
        ' pattern, notes, string_pence, postage_pence, total_pence, promo_code, discount_pence, scheduled_date, multi_discount_pence, marketing_opt_in, heard_from)' +
        ' VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(
        ref, token, 'booked', now, now, name, email, phone, method,
        method === 'post' ? address.line1 : '', method === 'post' ? address.line2 : '',
        method === 'post' ? address.city : '', method === 'post' ? address.postcode : '',
        racquets, clean(input.racquetModel, 120), stringType, tension,
        pattern, clean(input.notes, 1000), price.stringPence, price.postagePence, price.totalPence - discountPence,
        promo ? promo.code : null, discountPence, dropoffDate || null, price.multiDiscountPence, marketing ? 1 : 0, heardFrom
    );
    await db.prepare('INSERT INTO events (ref, status, at) VALUES (?, ?, ?)').run(ref, 'booked', now);
    // Ticking the box again undoes an earlier unsubscribe.
    if (marketing) await db.prepare('DELETE FROM unsubscribed WHERE email = ?').run(email);
    return await getOrder(ref);
}

export async function getOrder(ref) {
    const db = getDb();
    const order = await db.prepare('SELECT * FROM orders WHERE ref = ?').get(normaliseRef(ref));
    if (!order) return null;
    const events = await db.prepare('SELECT status, at FROM events WHERE ref = ? ORDER BY id').all(order.ref);
    return { ...order, events: events.map((e) => ({ ...e })) };
}

export async function findOrder(ref, email) {
    const order = await getOrder(ref);
    if (!order) return null;
    return order.email === clean(email, 200).toLowerCase() ? order : null;
}

export async function listOrders() {
    return (await getDb().prepare('SELECT * FROM orders ORDER BY created_at DESC').all()).map((o) => ({ ...o }));
}

export function nextStatus(status) {
    const i = STATUSES.indexOf(status);
    return i >= 0 && i < STATUSES.length - 1 ? STATUSES[i + 1] : null;
}

export async function advanceOrder(ref, details) {
    const order = await getOrder(ref);
    if (!order) return null;
    const next = nextStatus(order.status);
    if (!next) throw new ValidationError({ status: 'This order cannot move any further.' });
    // Payment gate: before work starts (upfront) or before it goes back (when-ready).
    const gate = paymentTiming() === 'upfront' ? 'strung' : 'returned';
    if (next === gate && !order.paid_at) {
        throw new ValidationError({
            status: gate === 'strung'
                ? 'This order has not been paid. Mark it paid before stringing.'
                : 'This order has not been paid. Mark it paid before returning the racquet.',
        });
    }
    const db = getDb();
    const now = new Date().toISOString();
    let courier = order.courier;
    let trackingNumber = order.tracking_number;
    if (next === 'returned' && order.method === 'post') {
        courier = COURIERS.includes(details && details.courier) ? details.courier : 'Other';
        trackingNumber = clean(details && details.trackingNumber, 60);
    }
    // A racquet that has just arrived takes the first day with room.
    const scheduled = order.scheduled_date || (next === 'received' ? await earliestDay(order.racquets, today()) : null);
    await db.prepare('UPDATE orders SET status = ?, updated_at = ?, courier = ?, tracking_number = ?, scheduled_date = ? WHERE ref = ?')
        .run(next, now, courier, trackingNumber, scheduled, order.ref);
    await db.prepare('INSERT INTO events (ref, status, at) VALUES (?, ?, ?)').run(order.ref, next, now);
    return await getOrder(order.ref);
}

// via: 'manual' (the owner saw a transfer or took cash) or 'card' (Stripe).
// Returns null when the order does not exist; throws when it cannot be paid.
export async function markPaid(ref, via) {
    const order = await getOrder(ref);
    if (!order) return null;
    if (order.status === 'cancelled') throw new ValidationError({ status: 'This order was cancelled.' });
    const db = getDb();
    const now = new Date().toISOString();
    // The WHERE clause makes this safe when Stripe's webhook and the customer's return arrive together.
    const result = await db.prepare('UPDATE orders SET paid_at = ?, paid_via = ?, updated_at = ? WHERE ref = ? AND paid_at IS NULL')
        .run(now, via === 'card' ? 'card' : 'manual', now, order.ref);
    if (!result.changes) throw new ValidationError({ status: 'This order is already marked paid.' });
    await db.prepare('INSERT INTO events (ref, status, at) VALUES (?, ?, ?)').run(order.ref, 'paid', now);
    return await getOrder(order.ref);
}

// The owner can move an order to any day, even a full one.
export async function rescheduleOrder(ref, date) {
    const order = await getOrder(ref);
    if (!order) return null;
    if (!isDate(date)) throw new ValidationError({ date: 'Choose a valid date.' });
    if (order.status === 'cancelled' || order.status === 'returned') throw new ValidationError({ status: 'This order is already finished.' });
    await getDb().prepare('UPDATE orders SET scheduled_date = ?, updated_at = ? WHERE ref = ?').run(date, new Date().toISOString(), order.ref);
    return await getOrder(order.ref);
}

export async function cancelOrder(ref) {
    const order = await getOrder(ref);
    if (!order) return null;
    if (order.status === 'returned' || order.status === 'cancelled') {
        throw new ValidationError({ status: 'This order is already finished.' });
    }
    const db = getDb();
    const now = new Date().toISOString();
    await db.prepare('UPDATE orders SET status = ?, updated_at = ? WHERE ref = ?').run('cancelled', now, order.ref);
    await db.prepare('INSERT INTO events (ref, status, at) VALUES (?, ?, ?)').run(order.ref, 'cancelled', now);
    return await getOrder(order.ref);
}

export function orderUrl(base, order) {
    return base + '/order/' + order.ref + '?t=' + order.token;
}
