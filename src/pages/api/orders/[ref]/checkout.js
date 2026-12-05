import { getOrder } from '@/lib/orders';
import { cardEnabled, createCheckout } from '@/lib/stripe';
import { siteUrl } from '@/lib/business';
import { allow, clientIp } from '@/lib/rateLimit';

// Starts a card payment for one order and returns the Stripe checkout address.
export default async function handler(req, res) {
    if (req.method !== 'POST') {
        res.setHeader('Allow', ['POST']);
        return res.status(405).json({ error: 'Method not allowed' });
    }
    if (!cardEnabled()) return res.status(503).json({ error: 'Card payment is not available right now. Please get in touch and we will sort it out.' });
    if (!allow('checkout:' + clientIp(req), 20, 15 * 60 * 1000)) {
        return res.status(429).json({ error: 'Too many attempts. Please wait a few minutes.' });
    }
    const order = await getOrder(req.query.ref);
    const token = (req.body || {}).t;
    if (!order || !token || token !== order.token) return res.status(404).json({ error: 'Order not found.' });
    if (order.paid_at) return res.status(400).json({ error: 'This order is already paid.' });
    if (order.status === 'cancelled') return res.status(400).json({ error: 'This order was cancelled.' });
    try {
        const url = await createCheckout(order, siteUrl(req));
        return res.status(200).json({ url });
    } catch (err) {
        console.error('Stripe checkout failed', err && err.message);
        return res.status(502).json({ error: 'Could not start the card payment. Please try again in a moment.' });
    }
}
