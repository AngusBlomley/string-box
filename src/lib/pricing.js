// Prices shown on the booking form and charged by the server.
// PLACEHOLDERS: every figure here needs confirming with the owner before launch.
export const STRINGS = [
    { id: 'synthetic', name: 'Synthetic gut', blurb: 'A crisp feel and good value.', label: 'Synthetic gut (solid core)', pricePence: 2500 },
    { id: 'multifilament', name: 'Multifilament', blurb: 'Soft and arm-friendly.', label: 'Multifilament', pricePence: 2800 },
    { id: 'polyester', name: 'Polyester', blurb: 'Control and spin for fast swings.', label: 'Polyester', pricePence: 2800 },
    { id: 'natural-gut', name: 'Natural gut', blurb: 'The most power and comfort.', label: 'Natural gut', pricePence: 5500 },
    { id: 'own', name: 'Your own string', blurb: 'Send it with your racquet.', label: 'I will send my own string', pricePence: 1500 },
];

export const PATTERNS = [
    { id: 'standard', label: 'Standard' },
    { id: 'fan', label: 'Fan' },
    { id: 'custom', label: 'Custom (describe in notes)' },
];

// One charge per order, whatever the number of racquets.
export const RETURN_POSTAGE_PENCE = 500;
export const MAX_RACQUETS = 6;
// Shown on the home page once set, e.g. 'Strung within 2 working days of arrival'.
// Left empty until the owner confirms a turnaround he can keep to.
export const TURNAROUND = '';
export const MIN_TENSION = 30;
export const MAX_TENSION = 70;

// Where the racquet is. Payment is tracked separately, because money and
// racquet can arrive in either order.
export const STATUSES = ['booked', 'received', 'strung', 'returned'];

export const STATUS_LABELS = {
    booked: 'Booked',
    received: 'Received',
    strung: 'Strung',
    paid: 'Paid',
    returned: 'Returned',
    cancelled: 'Cancelled',
};

// Automatic discount for several racquets in one order, set as 'racquets:percent%'
// in NEXT_PUBLIC_MULTI_RACQUET_DISCOUNT, e.g. '3:10%' for 10% off three or more.
// Empty means no offer. It applies to the restring price, not to postage.
export function multiRacquetOffer() {
    const match = String(process.env.NEXT_PUBLIC_MULTI_RACQUET_DISCOUNT || '').trim().match(/^(\d+):(\d{1,2})%$/);
    if (!match) return null;
    const offer = { minRacquets: Number(match[1]), percent: Number(match[2]) };
    return offer.minRacquets >= 2 && offer.percent > 0 ? offer : null;
}

export function quote(stringType, racquets, method) {
    const string = STRINGS.find((s) => s.id === stringType);
    if (!string) return null;
    const stringPence = string.pricePence * racquets;
    const offer = multiRacquetOffer();
    const multiDiscountPence = offer && racquets >= offer.minRacquets ? Math.round((stringPence * offer.percent) / 100) : 0;
    const postagePence = method === 'post' ? RETURN_POSTAGE_PENCE : 0;
    return { stringPence, multiDiscountPence, postagePence, totalPence: stringPence - multiDiscountPence + postagePence };
}

// The customer-facing checklist, in the order the chosen payment timing expects.
export function timeline(order, timing) {
    const at = (status) => {
        const e = (order.events || []).find((x) => x.status === status);
        return e ? e.at : null;
    };
    const step = (key) => ({ key, label: STATUS_LABELS[key], at: key === 'paid' ? order.paid_at || null : at(key) });
    const keys = timing === 'when-ready'
        ? ['booked', 'received', 'strung', 'paid', 'returned']
        : ['booked', 'paid', 'received', 'strung', 'returned'];
    return keys.map(step);
}

export function formatPence(pence) {
    return '£' + (pence / 100).toFixed(2);
}
