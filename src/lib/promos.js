// Promo codes live in the PROMO_CODES environment variable so they never
// reach the browser. Each is CODE:VALUE with an optional last day it works:
//   WELCOME10:10%            10% off, no end date
//   CLUB5:£5                 £5 off
//   XMAS15:15%:2026-12-31    15% off until the end of 31 December 2026
// Separate codes with commas. A discount applies to the restring price only,
// never to return postage.
export function promoCodes() {
    const codes = {};
    for (const part of String(process.env.PROMO_CODES || '').split(',')) {
        const [rawCode, rawValue, rawUntil] = part.split(':').map((s) => (s || '').trim());
        if (!rawCode || !rawValue) continue;
        if (rawUntil && !/^\d{4}-\d{2}-\d{2}$/.test(rawUntil)) continue;
        const percent = rawValue.match(/^(\d{1,2}|100)%$/);
        const fixed = rawValue.match(/^£?(\d+(?:\.\d{1,2})?)$/);
        const until = rawUntil || null;
        if (percent) codes[rawCode.toUpperCase()] = { type: 'percent', value: Number(percent[1]), until };
        else if (fixed) codes[rawCode.toUpperCase()] = { type: 'fixed', value: Math.round(Number(fixed[1]) * 100), until };
    }
    return codes;
}

export function normaliseCode(code) {
    return String(code == null ? '' : code).trim().toUpperCase().slice(0, 30);
}

function todayUk() {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London' }).format(new Date());
}

// Returns { code, discountPence } or null when the code is unknown or has expired.
export function applyPromo(code, stringPence) {
    const key = normaliseCode(code);
    const promo = key ? promoCodes()[key] : null;
    if (!promo) return null;
    if (promo.until && todayUk() > promo.until) return null;
    const raw = promo.type === 'percent' ? Math.round((stringPence * promo.value) / 100) : promo.value;
    return { code: key, discountPence: Math.min(raw, stringPence) };
}
