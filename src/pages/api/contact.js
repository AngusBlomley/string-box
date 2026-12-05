import { render, sendEmail } from '@/lib/email';
import { business } from '@/lib/business';
import { allow, clientIp } from '@/lib/rateLimit';

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        res.setHeader('Allow', ['POST']);
        return res.status(405).json({ error: 'Method not allowed' });
    }
    if (!allow('contact:' + clientIp(req), 5, 60 * 60 * 1000)) {
        return res.status(429).json({ error: 'Too many messages. Please try again later.' });
    }
    const body = req.body || {};
    const name = String(body.name || '').trim().slice(0, 100);
    const email = String(body.email || '').trim().slice(0, 200);
    const message = String(body.message || '').trim().slice(0, 3000);
    if (!name || !message || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
        return res.status(400).json({ error: 'Please fill in your name, a valid email address and a message.' });
    }
    const mail = render('Website message from ' + name, [
        { rows: [['From', name], ['Email', email]] },
        { p: message },
    ], 'Reply to this email to answer ' + name + '.');
    await sendEmail({ to: business().ownerEmails, ...mail, replyTo: email });
    return res.status(200).json({ ok: true });
}
