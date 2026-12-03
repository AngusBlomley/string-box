import crypto from 'crypto';

const COOKIE = 'sb_admin';

function expected() {
    const password = process.env.ADMIN_PASSWORD;
    if (!password) return null;
    return crypto.createHmac('sha256', password).update('stringbox-admin').digest('hex');
}

function same(a, b) {
    const x = crypto.createHash('sha256').update(String(a)).digest();
    const y = crypto.createHash('sha256').update(String(b)).digest();
    return crypto.timingSafeEqual(x, y);
}

export function checkPassword(password) {
    const real = process.env.ADMIN_PASSWORD;
    return Boolean(real) && same(password, real);
}

export function isAdmin(req) {
    const token = expected();
    const cookie = req.cookies && req.cookies[COOKIE];
    return Boolean(token && cookie) && same(cookie, token);
}

export function sessionCookie() {
    const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
    return COOKIE + '=' + expected() + '; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000' + secure;
}

export function clearCookie() {
    return COOKIE + '=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0';
}
