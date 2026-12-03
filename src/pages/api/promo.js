import { applyPromo } from '@/lib/promos';
import { quote } from '@/lib/pricing';
import { allow, clientIp } from '@/lib/rateLimit';

// Checks a promo code for the booking form. The order API checks it again.
export default function handler(req, res) {
    if (req.method !== 'POST') {
        res.setHeader('Allow', ['POST']);
        return res.status(405).json({ error: 'Method not allowed' });
    }
    if (!allow('promo:' + clientIp(req), 20, 15 * 60 * 1000)) {
        return res.status(429).json({ error: 'Too many attempts. Please wait a few minutes.' });
    }
    const body = req.body || {};
    const racquets = Number.parseInt(body.racquets, 10) || 1;
    const price = quote(body.stringType, racquets, body.method === 'dropoff' ? 'dropoff' : 'post');
    const promo = price ? applyPromo(body.code, price.stringPence - price.multiDiscountPence) : null;
    if (!promo) return res.status(404).json({ error: 'That code is not valid.' });
    return res.status(200).json({ code: promo.code, discountPence: promo.discountPence });
}
