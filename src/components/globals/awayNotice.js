import { useEffect, useState } from 'react';
import { awayUntil, longDay, postFrom } from '@/lib/away';

// A bar under the header while the owner is away. The date check runs in the
// browser too, because the home page is built ahead of time.
export default function AwayNotice() {
    const [until, setUntil] = useState(() => awayUntil());
    useEffect(() => setUntil(awayUntil()), []);
    if (!until) return null;
    return (
        <div className="print:hidden fixed bottom-0 inset-x-0 z-50 bg-midnight-blue text-white text-center text-sm font-karla px-4 py-2 shadow">
            {"We're away until " + longDay(until) + '. You can still book: drop-offs start that day, and please post racquets from ' + longDay(postFrom(until)) + '.'}
        </div>
    );
}
