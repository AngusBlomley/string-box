import crypto from 'crypto';
import { listOrders } from '@/lib/orders';
import { STRINGS } from '@/lib/pricing';
import { addDays } from '@/lib/schedule';

// A private, read-only calendar of stringing days. Subscribe to it once in
// Google Calendar ("Other calendars" > "From URL") using the address shown on
// the order board. The key in the address is the only thing protecting it.
function sameKey(a, b) {
    const x = crypto.createHash('sha256').update(String(a)).digest();
    const y = crypto.createHash('sha256').update(String(b)).digest();
    return crypto.timingSafeEqual(x, y);
}

function text(value) {
    return String(value == null ? '' : value).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

// Calendar files limit lines to 75 bytes; longer ones continue on a line starting with a space.
function fold(line) {
    const out = [];
    let rest = line;
    while (Buffer.byteLength(rest) > 73) {
        let cut = 73;
        while (Buffer.byteLength(rest.slice(0, cut)) > 73) cut--;
        out.push(rest.slice(0, cut));
        rest = ' ' + rest.slice(cut);
    }
    out.push(rest);
    return out.join('\r\n');
}

export default async function handler(req, res) {
    const key = process.env.CALENDAR_KEY;
    if (!key || !req.query.key || !sameKey(req.query.key, key)) return res.status(404).end();

    const orders = (await listOrders()).filter((o) => o.scheduled_date && (o.status === 'booked' || o.status === 'received'));
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//StringBox//Order board//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:StringBox stringing', 'X-WR-TIMEZONE:Europe/London'];
    for (const o of orders) {
        const string = STRINGS.find((s) => s.id === o.string_type);
        const start = o.scheduled_date.replace(/-/g, '');
        const end = addDays(o.scheduled_date, 1).replace(/-/g, '');
        const details = [
            'Order ' + o.ref + ' for ' + o.name,
            o.racquets + ' x ' + (string ? string.label : o.string_type) + ' at ' + o.tension + ' lbs, ' + o.pattern + ' pattern',
            o.racquet_model ? 'Racquet: ' + o.racquet_model : '',
            o.method === 'post' ? 'By post' : 'Drop-off and collect',
            o.status === 'booked' ? 'Racquet not yet received' : 'Racquet received',
            o.paid_at ? 'Paid' : 'NOT PAID',
            o.notes ? 'Notes: ' + o.notes : '',
        ].filter(Boolean).join('\n');
        lines.push(
            'BEGIN:VEVENT',
            'UID:' + o.ref + '@stringbox',
            'DTSTAMP:' + stamp,
            'DTSTART;VALUE=DATE:' + start,
            'DTEND;VALUE=DATE:' + end,
            'SUMMARY:' + text(o.racquets + ' x ' + (string ? string.name : o.string_type) + ' (' + o.ref + ')' + (o.paid_at ? '' : ' unpaid')),
            'DESCRIPTION:' + text(details),
            'TRANSP:TRANSPARENT',
            'END:VEVENT'
        );
    }
    lines.push('END:VCALENDAR');
    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.setHeader('Cache-Control', 'private, no-store');
    return res.status(200).send(lines.map(fold).join('\r\n') + '\r\n');
}
