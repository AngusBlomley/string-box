import { getOrder, markPaid, ValidationError } from '@/lib/orders';
import { getStripe, sessionPaysOrder } from '@/lib/stripe';
import { sendStatusEmails } from '@/lib/email';
import { siteUrl } from '@/lib/business';

// Stripe signs the exact bytes it sends, so the body must not be parsed first.
export const config = { api: { bodyParser: false } };

async function rawBody(req) {
    const chunks = [];
    for await (const chunk of req) chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
    return Buffer.concat(chunks);
}

// Stripe calls this when a checkout completes. It is what marks an order paid
// even if the customer closes the tab before returning to the site.
export default async function handler(req, res) {
    if (req.method !== 'POST') {
        res.setHeader('Allow', ['POST']);
        return res.status(405).end();
    }
    const stripe = getStripe();
    const secret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!stripe || !secret) return res.status(503).json({ error: 'Stripe is not configured.' });

    let event;
    try {
        // The async check uses Web Crypto, which works on Cloudflare Workers as well as Node.
        event = await stripe.webhooks.constructEventAsync(await rawBody(req), req.headers['stripe-signature'], secret);
    } catch (err) {
        console.error('Stripe webhook rejected:', err && err.message);
        return res.status(400).json({ error: 'Invalid signature.' });
    }

    if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
        const session = event.data.object;
        const order = session.metadata && session.metadata.ref ? await getOrder(session.metadata.ref) : null;
        if (order && sessionPaysOrder(session, order)) {
            try {
                const paid = await markPaid(order.ref, 'card');
                if (paid) await sendStatusEmails(paid, siteUrl(req), 'paid');
            } catch (err) {
                // Already marked paid by the customer's return to the site: nothing to do.
                if (!(err instanceof ValidationError)) throw err;
            }
        } else if (order) {
            console.error('Stripe session does not match order', order.ref);
        }
    }
    return res.status(200).json({ received: true });
}
