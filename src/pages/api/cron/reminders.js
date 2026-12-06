import crypto from 'crypto';
import { isAdmin } from '@/lib/adminAuth';
import { siteUrl } from '@/lib/business';
import { sendDueReminders } from '@/lib/marketing';

// Sends due restring reminders. The worker's daily cron trigger (custom-worker.js) calls it with
// "Authorization: Bearer <CRON_SECRET>". A signed-in admin can also run it, and
// can pass ?ref= to limit it to one order.
function cronAllowed(req) {
    const secret = process.env.CRON_SECRET;
    const given = req.headers.authorization || '';
    if (!secret) return false;
    const a = crypto.createHash('sha256').update(given).digest();
    const b = crypto.createHash('sha256').update('Bearer ' + secret).digest();
    return crypto.timingSafeEqual(a, b);
}

export default async function handler(req, res) {
    if (req.method !== 'GET' && req.method !== 'POST') {
        res.setHeader('Allow', ['GET', 'POST']);
        return res.status(405).json({ error: 'Method not allowed' });
    }
    const admin = isAdmin(req);
    if (!admin && !cronAllowed(req)) return res.status(401).json({ error: 'Not allowed' });
    const ref = admin && req.query.ref ? String(req.query.ref) : undefined;
    const sent = await sendDueReminders(siteUrl(req), { ref });
    return res.status(200).json({ sent });
}
