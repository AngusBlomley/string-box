import { createOrder, orderUrl, ValidationError } from '@/lib/orders';
import { sendStatusEmails } from '@/lib/email';
import { siteUrl } from '@/lib/business';
import { allow, clientIp } from '@/lib/rateLimit';

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        res.setHeader('Allow', ['POST']);
        return res.status(405).json({ error: 'Method not allowed' });
    }
    if (!allow('order:' + clientIp(req), 10, 60 * 60 * 1000)) {
        return res.status(429).json({ error: 'Too many bookings from this connection. Please try again later.' });
    }
    const body = req.body || {};
    // Hidden field that only bots fill in.
    if (body.website) return res.status(200).json({ ok: true });
    try {
        const order = await createOrder(body);
        const base = siteUrl(req);
        await sendStatusEmails(order, base);
        return res.status(201).json({ ref: order.ref, url: '/order/' + order.ref + '?t=' + order.token });
    } catch (err) {
        if (err instanceof ValidationError) return res.status(400).json({ error: 'Please check the form.', fields: err.fields });
        console.error('Order failed', err);
        return res.status(500).json({ error: 'Something went wrong saving your booking. Please try again.' });
    }
}
