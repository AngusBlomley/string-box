// Small in-memory limiter. Enough to blunt form spam and password guessing
// on a single instance; a hosted deployment should use the platform's own.
const buckets = globalThis.__stringboxLimits || (globalThis.__stringboxLimits = new Map());

export function clientIp(req) {
    const forwarded = req.headers['x-forwarded-for'];
    return (forwarded ? String(forwarded).split(',')[0].trim() : '') || (req.socket && req.socket.remoteAddress) || 'unknown';
}

export function allow(key, limit, windowMs) {
    // Off in local development so the order-loop test can run repeatedly.
    if (process.env.NODE_ENV === 'development') return true;
    const now = Date.now();
    const hits = (buckets.get(key) || []).filter((t) => now - t < windowMs);
    if (hits.length >= limit) {
        buckets.set(key, hits);
        return false;
    }
    hits.push(now);
    buckets.set(key, hits);
    return true;
}
