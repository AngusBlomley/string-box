import { getDb } from './db';
import { business, paymentTiming } from './business';
import { STRINGS, formatPence } from './pricing';
import { orderUrl } from './orders';
import { cardEnabled } from './stripe';

// Every email is recorded in the outbox table. With RESEND_API_KEY set it is
// also sent for real; without it the outbox page is the only place it shows.
export async function sendEmail({ to, subject, text, ref }) {
    const db = getDb();
    const b = business();
    const key = process.env.RESEND_API_KEY;
    let delivery = 'local only';
    if (key) {
        try {
            const res = await fetch('https://api.resend.com/emails', {
                method: 'POST',
                headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
                body: JSON.stringify({ from: b.fromEmail, to: [to], subject, text }),
            });
            delivery = res.ok ? 'sent' : 'failed (' + res.status + ')';
        } catch (err) {
            delivery = 'failed (network)';
        }
    }
    await db.prepare('INSERT INTO outbox (at, to_addr, subject, body, ref, delivery) VALUES (?, ?, ?, ?, ?, ?)')
        .run(new Date().toISOString(), to, subject, text, ref || null, delivery);
    return delivery;
}

export async function listOutbox() {
    return (await getDb().prepare('SELECT * FROM outbox ORDER BY id DESC LIMIT 200').all()).map((m) => ({ ...m }));
}

function stringLabel(order) {
    const s = STRINGS.find((x) => x.id === order.string_type);
    return s ? s.label : order.string_type;
}

function day(iso) {
    return new Date(iso + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
}

function summary(order) {
    const lines = [
        'Order reference: ' + order.ref,
        'Racquets: ' + order.racquets + (order.racquet_model ? ' (' + order.racquet_model + ')' : ''),
        'String: ' + stringLabel(order),
        'Tension: ' + order.tension + ' lbs',
        ...(order.multi_discount_pence ? ['Multi-racquet discount: -' + formatPence(order.multi_discount_pence)] : []),
        ...(order.discount_pence ? ['Discount (' + order.promo_code + '): -' + formatPence(order.discount_pence)] : []),
        'Total: ' + formatPence(order.total_pence) +
            (order.postage_pence ? ' (includes ' + formatPence(order.postage_pence) + ' return postage)' : ''),
    ];
    return lines.join('\n');
}

function payBlock(order, b, link) {
    const card = cardEnabled();
    const lines = ['Amount due: ' + formatPence(order.total_pence)];
    if (card) lines.push('Pay securely by card: ' + link);
    if (b.bank) {
        lines.push((card ? 'Or pay by bank transfer:\n' : 'Pay by bank transfer:\n') +
            'Account name: ' + b.bank.accountName + '\n' +
            'Sort code: ' + b.bank.sortCode + '\n' +
            'Account number: ' + b.bank.accountNumber + '\n' +
            'Payment reference: ' + order.ref);
    }
    if (!card && !b.bank) lines.push('Pay in person when you hand over or collect your racquet.');
    return lines.join('\n\n');
}

function customerEmail(order, base, kind) {
    const b = business();
    const link = orderUrl(base, order);
    const sign = '\n\nFollow your order: ' + link + '\n\n' + b.name;
    const hello = 'Hi ' + order.name + ',\n\n';
    const upfront = paymentTiming() === 'upfront';
    switch (kind) {
        case 'booked':
            return {
                subject: 'Your ' + b.name + ' booking ' + order.ref,
                text: hello + 'Thanks for booking a restring.' + (upfront ? '' : ' There is nothing to pay yet.') + '\n\n' + summary(order) + '\n\n' +
                    (upfront
                        ? payBlock(order, b, link) + '\n\nWe start work once your payment and your racquet have both arrived.' +
                          (order.method === 'dropoff' ? ' You can also pay in cash when you drop it off.' : '') + '\n\n'
                        : '') +
                    (order.method === 'post'
                        ? 'Post your racquet to:\n' + b.postalAddress.join('\n') +
                          '\n\nPut a note with your order reference ' + order.ref + ' inside the parcel.'
                        : 'Drop your racquet off' + (order.scheduled_date ? ' on ' + day(order.scheduled_date) : '') + ': ' + b.dropoffInfo + '\nPlease quote your order reference ' + order.ref + '.') +
                    sign,
            };
        case 'received':
            return {
                subject: 'We have your racquet (' + order.ref + ')',
                text: hello + 'Your racquet has arrived safely.' +
                    (order.scheduled_date ? ' It is booked in for stringing on ' + day(order.scheduled_date) + '.' : ' It is in the queue for stringing.') +
                    ' We will email you as soon as it is ready.' + sign,
            };
        case 'strung':
            return {
                subject: 'Your racquet is ready (' + order.ref + ')',
                text: hello + 'Your racquet is strung and ready.\n\n' +
                    (order.paid_at
                        ? (order.method === 'post' ? 'We will post it back to you shortly.' : 'It is ready to collect.')
                        : payBlock(order, b, link) + '\n\n' +
                          (order.method === 'post'
                              ? 'We will post it back as soon as the payment shows.'
                              : 'You can also pay when you collect it.')) +
                    sign,
            };
        case 'paid':
            return {
                subject: 'Payment received (' + order.ref + ')',
                text: hello + 'Thank you. We have received ' + formatPence(order.total_pence) + ' for order ' + order.ref + '.\n\n' +
                    (order.status === 'strung'
                        ? (order.method === 'post' ? 'Your racquet will be posted back shortly.' : 'Your racquet is ready to collect.')
                        : 'We will email you again when your racquet is strung.') + sign,
            };
        case 'returned':
            return {
                subject: order.method === 'post' ? 'Your racquet is on its way (' + order.ref + ')' : 'Thanks for collecting (' + order.ref + ')',
                text: hello +
                    (order.method === 'post'
                        ? 'Your racquet has been posted back to you' + (order.courier ? ' with ' + order.courier : '') + '.' +
                          (order.tracking_number ? '\nTracking number: ' + order.tracking_number : '')
                        : 'Your racquet has been collected.') +
                    '\n\nEnjoy the fresh strings. If you were happy with the service, a short review would mean a lot.' + sign,
            };
        case 'cancelled':
            return {
                subject: 'Your booking ' + order.ref + ' has been cancelled',
                text: hello + 'Your booking ' + order.ref + ' has been cancelled. Reply to this email if that is a mistake.' + sign,
            };
        default:
            return null;
    }
}

export async function sendStatusEmails(order, base, kind) {
    const b = business();
    kind = kind || order.status;
    const mail = customerEmail(order, base, kind);
    if (mail) await sendEmail({ to: order.email, subject: mail.subject, text: mail.text, ref: order.ref });
    if (kind === 'booked') {
        await sendEmail({
            to: b.ownerEmail,
            subject: 'New booking ' + order.ref + ' from ' + order.name,
            text: 'A new restring has been booked.\n\n' + summary(order) +
                '\nPattern: ' + order.pattern +
                '\nMethod: ' + (order.method === 'post' ? 'Post' : 'Drop-off' + (order.scheduled_date ? ' on ' + day(order.scheduled_date) : '')) +
                '\nCustomer: ' + order.name + ', ' + order.email + (order.phone ? ', ' + order.phone : '') +
                (order.notes ? '\nNotes: ' + order.notes : '') +
                '\n\nOrder board: ' + base + '/admin',
            ref: order.ref,
        });
    }
}
