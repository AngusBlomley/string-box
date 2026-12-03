import { findOrder } from '@/lib/orders';
import { allow, clientIp } from '@/lib/rateLimit';

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        res.setHeader('Allow', ['POST']);
        return res.status(405).json({ error: 'Method not allowed' });
    }
    if (!allow('find:' + clientIp(req), 20, 15 * 60 * 1000)) {
        return res.status(429).json({ error: 'Too many attempts. Please wait a few minutes.' });
    }
    const body = req.body || {};
    const order = await findOrder(body.ref, body.email);
    if (!order) return res.status(404).json({ error: 'No order matches that reference and email address.' });
    return res.status(200).json({ url: '/order/' + order.ref + '?t=' + order.token });
}
