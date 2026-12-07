import { getDb } from './db';
import { business, paymentTiming } from './business';
import { STRINGS, formatPence } from './pricing';
import { orderUrl } from './orders';
import { applyPromo } from './promos';
import { cardEnabled } from './stripe';
import { heardFromLabel } from './heardFrom';
import { awayUntil, longDay, postFrom } from './away';

// Every email is recorded in the outbox table. With RESEND_API_KEY set it is
// also sent for real; without it the outbox page is the only place it shows.
// html is optional: messages built with render() have both a styled HTML part
// and a plain-text part for mail apps that do not show HTML.
export async function sendEmail({ to, subject, text, html, ref, replyTo, headers }) {
    const db = getDb();
    const b = business();
    const key = process.env.RESEND_API_KEY;
    let delivery = 'local only';
    if (key) {
        try {
            const res = await fetch('https://api.resend.com/emails', {
                method: 'POST',
                headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    from: b.fromEmail, to: Array.isArray(to) ? to : [to], subject, text,
                    ...(html ? { html } : {}),
                    ...(replyTo ? { reply_to: replyTo } : {}),
                    ...(headers ? { headers } : {}),
                }),
            });
            delivery = res.ok ? 'sent' : 'failed (' + res.status + ')';
        } catch (err) {
            delivery = 'failed (network)';
        }
    }
    await db.prepare('INSERT INTO outbox (at, to_addr, subject, body, html, ref, delivery) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .run(new Date().toISOString(), Array.isArray(to) ? to.join(', ') : to, subject, text, html || null, ref || null, delivery);
    return delivery;
}

export async function listOutbox() {
    return (await getDb().prepare('SELECT * FROM outbox ORDER BY id DESC LIMIT 200').all()).map((m) => ({ ...m }));
}

// ---------- rendering ----------
// An email is a list of blocks, rendered twice: as plain text and as HTML.
//   { p: 'text' }                              a paragraph
//   { rows: [[label, value, strong?], ...] }   a details table
//   { lines: ['...', '...'] }                  an address-style box
//   { button: { label, href, primary? } }     a button (a labelled link in plain text)
//   { small: 'text', href? }                   small grey print, optionally a link

const NAVY = '#2A3756';
const YELLOW = '#DDEE23';
const FONT = "font-family:Helvetica,Arial,sans-serif;";

function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function renderText(blocks, name) {
    return blocks.map((x) => {
        if (x.p !== undefined) return x.p;
        if (x.rows) return x.rows.map(([k, v]) => k + ': ' + v).join('\n');
        if (x.lines) return x.lines.join('\n');
        if (x.button) return x.button.label + ': ' + x.button.href;
        if (x.small !== undefined) return x.small + (x.href ? ': ' + x.href : '');
        return '';
    }).join('\n\n') + '\n\n' + name;
}

function htmlBlock(x) {
    if (x.p !== undefined) {
        return '<p style="margin:0 0 18px;' + FONT + 'font-size:16px;line-height:1.5;color:' + NAVY + ';">' + esc(x.p).replace(/\n/g, '<br>') + '</p>';
    }
    if (x.rows) {
        const rows = x.rows.map(([k, v, strong], i) =>
            '<tr><td style="padding:10px 14px;' + FONT + 'font-size:14px;color:#5b6478;' + (i ? 'border-top:1px solid #e3e7ec;' : '') + '">' + esc(k) + '</td>' +
            '<td align="right" style="padding:10px 14px;' + FONT + 'font-size:14px;color:' + NAVY + ';' + (strong ? 'font-weight:bold;font-size:16px;' : '') + (i ? 'border-top:1px solid #e3e7ec;' : '') + '">' + esc(v) + '</td></tr>').join('');
        return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 22px;background:#F7F9F9;border-radius:8px;border-collapse:separate;">' + rows + '</table>';
    }
    if (x.lines) {
        return '<div style="margin:0 0 18px;padding:14px 16px;background:#F7F9F9;border-left:4px solid ' + YELLOW + ';' + FONT + 'font-size:15px;line-height:1.5;color:' + NAVY + ';">' + x.lines.map(esc).join('<br>') + '</div>';
    }
    if (x.button) {
        const bg = x.button.primary ? YELLOW : NAVY;
        const fg = x.button.primary ? NAVY : '#ffffff';
        return '<table role="presentation" cellpadding="0" cellspacing="0" style="margin:4px 0 24px;"><tr>' +
            '<td style="background:' + bg + ';border-radius:8px;">' +
            '<a href="' + esc(x.button.href) + '" style="display:inline-block;padding:14px 28px;' + FONT + 'font-size:16px;font-weight:bold;color:' + fg + ';text-decoration:none;border-radius:8px;">' + esc(x.button.label) + '</a>' +
            '</td></tr></table>';
    }
    if (x.small !== undefined) {
        const inner = x.href ? '<a href="' + esc(x.href) + '" style="color:#7a8394;text-decoration:underline;">' + esc(x.small) + '</a>' : esc(x.small);
        return '<p style="margin:0 0 14px;' + FONT + 'font-size:13px;line-height:1.5;color:#7a8394;">' + inner + '</p>';
    }
    return '';
}

function renderHtml(subject, blocks, name, footer) {
    return '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
        '<meta name="color-scheme" content="light"><title>' + esc(subject) + '</title></head>' +
        '<body style="margin:0;padding:0;background:#eef1f4;">' +
        '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef1f4;"><tr><td align="center" style="padding:24px 12px;">' +
        '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:12px;overflow:hidden;">' +
        '<tr><td style="background:' + NAVY + ';padding:22px 28px;border-bottom:4px solid ' + YELLOW + ';' + FONT + 'font-size:26px;letter-spacing:-0.5px;color:#ffffff;">' +
        '<b>String</b>Box</td></tr>' +
        '<tr><td style="padding:28px 28px 8px;">' + blocks.map(htmlBlock).join('') + '</td></tr>' +
        '<tr><td style="padding:16px 28px 24px;border-top:1px solid #e3e7ec;' + FONT + 'font-size:12px;line-height:1.5;color:#7a8394;">' + esc(name) + (footer ? ' · ' + esc(footer) : '') + '</td></tr>' +
        '</table></td></tr></table></body></html>';
}

export function render(subject, blocks, footer) {
    const name = business().name;
    return { subject, text: renderText(blocks, name), html: renderHtml(subject, blocks, name, footer) };
}

// ---------- content ----------

export function stringLabel(order) {
    const s = STRINGS.find((x) => x.id === order.string_type);
    return s ? s.label : order.string_type;
}

export function day(iso) {
    return new Date(iso + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
}

function summaryRows(order) {
    return [
        ['Order reference', order.ref],
        ['Racquets', order.racquets + (order.racquet_model ? ' (' + order.racquet_model + ')' : '')],
        ['String', stringLabel(order)],
        ['Tension', order.tension + ' lbs'],
        ...(order.multi_discount_pence ? [['Multi-racquet discount', '-' + formatPence(order.multi_discount_pence)]] : []),
        ...(order.discount_pence ? [['Discount (' + order.promo_code + ')', '-' + formatPence(order.discount_pence)]] : []),
        ...(order.postage_pence ? [['Return postage', formatPence(order.postage_pence)]] : []),
        ['Total', formatPence(order.total_pence), true],
    ];
}

function payBlocks(order, b, link) {
    const card = cardEnabled();
    const blocks = [];
    if (card) blocks.push({ button: { label: 'Pay ' + formatPence(order.total_pence) + ' by card', href: link, primary: true } });
    if (b.bank) {
        blocks.push({ p: (card ? 'Or pay ' : 'Pay ') + formatPence(order.total_pence) + ' by bank transfer:' });
        blocks.push({ rows: [
            ['Account name', b.bank.accountName],
            ['Sort code', b.bank.sortCode],
            ['Account number', b.bank.accountNumber],
            ['Payment reference', order.ref, true],
        ] });
    }
    if (!card && !b.bank) blocks.push({ p: 'Amount due: ' + formatPence(order.total_pence) + '. Pay in person when you hand over or collect your racquet.' });
    return blocks;
}

export function slipUrl(base, order) {
    return base + '/slip/' + order.ref + '?t=' + order.token;
}

function customerBlocks(order, base, kind) {
    const b = business();
    const link = orderUrl(base, order);
    const slip = slipUrl(base, order);
    const hello = { p: 'Hi ' + order.name + ',' };
    const upfront = paymentTiming() === 'upfront';
    const readyLine = order.method === 'post' ? 'We will post it back to you shortly.' : 'It is ready to collect.';
    switch (kind) {
        case 'booked':
            return {
                subject: 'Your ' + b.name + ' booking ' + order.ref,
                blocks: [
                    hello,
                    { p: 'Thanks for booking a restring.' + (upfront ? '' : ' There is nothing to pay yet.') },
                    { rows: summaryRows(order) },
                    ...(upfront ? [
                        ...payBlocks(order, b, link),
                        { p: 'We start work once your payment and your racquet have both arrived.' +
                            (order.method === 'dropoff' ? ' You can also pay in cash when you drop it off.' : '') },
                    ] : []),
                    ...(order.method === 'post'
                        ? [...(awayUntil() ? [{ p: 'We are away until ' + longDay(awayUntil()) + '. Please post your racquet from ' + longDay(postFrom(awayUntil())) + ', so it arrives when we are back.' }] : []),
                           { p: 'Post your racquet to:' }, { lines: b.postalAddress },
                           { p: 'Print your booking slip and put it inside the parcel. No printer? A handwritten note with your order reference ' + order.ref + ' and your name will do.' },
                           { button: { label: 'Print your booking slip', href: slip } }]
                        : [{ p: 'Drop your racquet off' + (order.scheduled_date ? ' on ' + day(order.scheduled_date) : '') + ':' },
                           { lines: [b.dropoffInfo] },
                           { p: 'Bring your booking slip, or just quote your order reference ' + order.ref + ' when you hand it over.' },
                           { small: 'Open your booking slip', href: slip }]),
                ],
            };
        case 'received':
            return {
                subject: 'We have your racquet (' + order.ref + ')',
                blocks: [hello, { p: 'Your racquet has arrived safely.' +
                    (order.scheduled_date ? ' It is booked in for stringing on ' + day(order.scheduled_date) + '.' : ' It is in the queue for stringing.') +
                    ' We will email you as soon as it is ready.' }],
            };
        case 'strung':
            return {
                subject: 'Your racquet is ready (' + order.ref + ')',
                blocks: [hello, { p: 'Your racquet is strung and ready.' },
                    ...(order.paid_at
                        ? [{ p: readyLine }]
                        : [...payBlocks(order, b, link),
                           { p: order.method === 'post' ? 'We will post it back as soon as the payment shows.' : 'You can also pay when you collect it.' }]),
                ],
            };
        case 'paid':
            return {
                subject: 'Payment received (' + order.ref + ')',
                blocks: [hello,
                    { p: 'Thank you. We have received ' + formatPence(order.total_pence) + ' for order ' + order.ref + '.' },
                    { p: order.status === 'strung'
                        ? (order.method === 'post' ? 'Your racquet will be posted back shortly.' : 'Your racquet is ready to collect.')
                        : 'We will email you again when your racquet is strung.' }],
            };
        case 'returned':
            return {
                subject: order.method === 'post' ? 'Your racquet is on its way (' + order.ref + ')' : 'Thanks for collecting (' + order.ref + ')',
                blocks: [hello,
                    { p: order.method === 'post'
                        ? 'Your racquet has been posted back to you' + (order.courier ? ' with ' + order.courier : '') + '.'
                        : 'Your racquet has been collected.' },
                    ...(order.method === 'post' && order.tracking_number ? [{ rows: [['Tracking number', order.tracking_number, true]] }] : []),
                    { p: 'Enjoy the fresh strings. If you were happy with the service, a short review would mean a lot.' }],
            };
        case 'cancelled':
            return {
                subject: 'Your booking ' + order.ref + ' has been cancelled',
                blocks: [hello, { p: 'Your booking ' + order.ref + ' has been cancelled. Reply to this email if that is a mistake.' }],
            };
        default:
            return null;
    }
}

function customerEmail(order, base, kind) {
    const mail = customerBlocks(order, base, kind);
    if (!mail) return null;
    const link = orderUrl(base, order);
    // The pay button already opens the order page, so it gets a quiet link rather than a second button.
    const hasButton = mail.blocks.some((x) => x.button);
    mail.blocks.push(hasButton
        ? { small: 'Follow your order at any time', href: link }
        : { button: { label: 'Track your order', href: link } });
    return render(mail.subject, mail.blocks, 'Questions? Just reply to this email.');
}

export async function sendStatusEmails(order, base, kind) {
    const b = business();
    kind = kind || order.status;
    const mail = customerEmail(order, base, kind);
    if (mail) await sendEmail({ to: order.email, ...mail, ref: order.ref, replyTo: b.contactEmail });
    if (kind === 'booked') {
        const owner = render('New booking ' + order.ref + ' from ' + order.name, [
            { p: 'A new restring has been booked.' },
            { rows: [
                ['Customer', order.name],
                ['Email', order.email],
                ...(order.phone ? [['Phone', order.phone]] : []),
                ['Method', order.method === 'post' ? 'Post' : 'Drop-off' + (order.scheduled_date ? ' on ' + day(order.scheduled_date) : '')],
                ['Pattern', order.pattern],
                ...(order.heard_from ? [['Heard about us', heardFromLabel(order.heard_from)]] : []),
            ] },
            { rows: summaryRows(order) },
            ...(order.notes ? [{ p: 'Notes: ' + order.notes }] : []),
            { button: { label: 'Open order board', href: base + '/admin' } },
        ], 'Reply to this email to answer the customer.');
        await sendEmail({ to: b.ownerEmails, ...owner, ref: order.ref, replyTo: order.email });
    }
}

export function unsubscribeUrl(base, order) {
    return base + '/unsubscribe?ref=' + order.ref + '&t=' + order.token;
}

// The restring reminder for customers who ticked the marketing box. The code in
// RESTRING_REMINDER_PROMO is offered only while it is valid in PROMO_CODES.
export function reminderEmail(order, base) {
    const code = process.env.RESTRING_REMINDER_PROMO;
    const promo = code ? applyPromo(code, 10000) : null;
    const racquet = order.racquet_model || (order.racquets > 1 ? 'your racquets' : 'your racquet');
    const mail = render('Time for a restring?', [
        { p: 'Hi ' + order.name + ',' },
        { p: 'It has been a while since we strung ' + racquet + '. Strings lose tension and bite with play, even when they look fine, so now is a good time for a fresh set.' },
        { rows: [
            ['Last time', order.racquets + (order.racquets > 1 ? ' racquets' : ' racquet') + (order.racquet_model ? ' (' + order.racquet_model + ')' : '')],
            ['String', stringLabel(order)],
            ['Tension', order.tension + ' lbs'],
        ] },
        ...(promo ? [{ p: 'Use code ' + promo.code + ' when you book for money off your next restring.' }] : []),
        { button: { label: 'Book a restring', href: base + '/stringing', primary: true } },
        { small: 'You are getting this because you asked for restring reminders when you booked. Unsubscribe', href: unsubscribeUrl(base, order) },
    ], 'Questions? Just reply to this email.');
    // One-click unsubscribe (RFC 8058): mail apps POST to this address.
    const headers = {
        'List-Unsubscribe': '<' + base + '/api/unsubscribe?ref=' + order.ref + '&t=' + order.token + '>',
        'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    };
    return { ...mail, headers };
}
