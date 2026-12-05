import { isAdmin } from '@/lib/adminAuth';
import { siteUrl } from '@/lib/business';
import { csvCell, mailingList } from '@/lib/marketing';

// Customers who ticked the marketing box and have not unsubscribed.
export default async function handler(req, res) {
    if (!isAdmin(req)) return res.status(401).json({ error: 'Sign in first' });
    const people = await mailingList(siteUrl(req));
    const lines = [['Name', 'Email', 'Last order', 'Last order date', 'Unsubscribe link']]
        .concat(people.map((p) => [p.name, p.email, p.lastOrder, p.lastOrderDate, p.unsubscribeLink]))
        .map((row) => row.map(csvCell).join(','));
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="stringbox-mailing-list.csv"');
    res.setHeader('Cache-Control', 'private, no-store');
    return res.status(200).send(lines.join('\r\n') + '\r\n');
}
