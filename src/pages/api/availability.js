import { upcomingDays, turnaroundDays } from '@/lib/schedule';
import { awayUntil } from '@/lib/away';

// What the booking form needs: which days have room, and the current turnaround.
export default async function handler(req, res) {
    const racquets = Math.min(Math.max(Number.parseInt(req.query.racquets, 10) || 1, 1), 12);
    const days = (await upcomingDays(15)).map((d) => ({
        date: d.date,
        full: !(d.free >= racquets || (racquets > d.capacity && d.used === 0)),
    }));
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({ days, turnaround: await turnaroundDays(racquets), awayUntil: awayUntil() });
}
