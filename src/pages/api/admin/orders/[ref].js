import { isAdmin } from '@/lib/adminAuth';
import { advanceOrder, cancelOrder, markPaid, rescheduleOrder, ValidationError } from '@/lib/orders';
import { sendStatusEmails } from '@/lib/email';
import { siteUrl } from '@/lib/business';

export default async function handler(req, res) {
    if (!isAdmin(req)) return res.status(401).json({ error: 'Please sign in.' });
    if (req.method !== 'POST') {
        res.setHeader('Allow', ['POST']);
        return res.status(405).json({ error: 'Method not allowed' });
    }
    const body = req.body || {};
    try {
        let order;
        if (body.action === 'cancel') order = await cancelOrder(req.query.ref);
        else if (body.action === 'paid') order = await markPaid(req.query.ref);
        else if (body.action === 'reschedule') order = await rescheduleOrder(req.query.ref, body.date);
        else order = await advanceOrder(req.query.ref, { courier: body.courier, trackingNumber: body.trackingNumber });
        if (!order) return res.status(404).json({ error: 'Order not found.' });
        // Moving an order between days is the owner's own planning: no email.
        if (body.action !== 'reschedule') await sendStatusEmails(order, siteUrl(req), body.action === 'paid' ? 'paid' : order.status);
        return res.status(200).json({ ref: order.ref, status: order.status, paid: Boolean(order.paid_at) });
    } catch (err) {
        if (err instanceof ValidationError) return res.status(400).json({ error: Object.values(err.fields)[0] });
        console.error('Order update failed', err);
        return res.status(500).json({ error: 'Could not update the order.' });
    }
}
