import { orderForLink, unsubscribe } from '@/lib/marketing';
import { allow, clientIp } from '@/lib/rateLimit';

// POST only: mail scanners open links, so a GET never unsubscribes. Takes ref
// and t from the query (one-click List-Unsubscribe) or the JSON body (the page).
export default async function handler(req, res) {
    if (req.method !== 'POST') {
        res.setHeader('Allow', ['POST']);
        return res.status(405).json({ error: 'Method not allowed' });
    }
    if (!allow('unsubscribe:' + clientIp(req), 30, 60 * 60 * 1000)) {
        return res.status(429).json({ error: 'Too many requests. Please try again later.' });
    }
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const order = await orderForLink(req.query.ref || body.ref, req.query.t || body.t);
    if (!order) return res.status(404).json({ error: 'That unsubscribe link is not valid.' });
    await unsubscribe(order.email);
    return res.status(200).json({ ok: true });
}
