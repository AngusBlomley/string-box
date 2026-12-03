import { checkPassword, sessionCookie, clearCookie } from '@/lib/adminAuth';
import { allow, clientIp } from '@/lib/rateLimit';

export default function handler(req, res) {
    if (req.method === 'DELETE') {
        res.setHeader('Set-Cookie', clearCookie());
        return res.status(200).json({ ok: true });
    }
    if (req.method !== 'POST') {
        res.setHeader('Allow', ['POST', 'DELETE']);
        return res.status(405).json({ error: 'Method not allowed' });
    }
    if (!process.env.ADMIN_PASSWORD) {
        return res.status(503).json({ error: 'ADMIN_PASSWORD is not set, so the order board is locked.' });
    }
    if (!allow('login:' + clientIp(req), 8, 15 * 60 * 1000)) {
        return res.status(429).json({ error: 'Too many attempts. Please wait a few minutes.' });
    }
    if (!checkPassword((req.body || {}).password || '')) {
        return res.status(401).json({ error: 'Wrong password.' });
    }
    res.setHeader('Set-Cookie', sessionCookie());
    return res.status(200).json({ ok: true });
}
