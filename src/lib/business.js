// Server-only business details, read from the environment so real bank
// details and addresses never live in the repository.
export function business() {
    const env = process.env;
    return {
        name: env.BUSINESS_NAME || 'StringBox',
        ownerEmail: env.OWNER_EMAIL || 'owner@example.com',
        fromEmail: env.FROM_EMAIL || 'StringBox <orders@example.com>',
        postalAddress: (env.POSTAL_ADDRESS || 'StringBox|Address line 1|Town|POSTCODE').split('|'),
        dropoffInfo: env.DROPOFF_INFO || 'Drop-off address and opening hours to be confirmed.',
        bank: {
            accountName: env.BANK_ACCOUNT_NAME || 'StringBox',
            sortCode: env.BANK_SORT_CODE || '00-00-00',
            accountNumber: env.BANK_ACCOUNT_NUMBER || '00000000',
        },
    };
}

// 'upfront': the customer pays after booking and work starts once paid.
// 'when-ready': the customer pays once the racquet is strung, before it goes back.
export function paymentTiming() {
    return process.env.PAYMENT_TIMING === 'when-ready' ? 'when-ready' : 'upfront';
}

export function siteUrl(req) {
    if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, '');
    const proto = req.headers['x-forwarded-proto'] || 'http';
    return proto + '://' + req.headers.host;
}
