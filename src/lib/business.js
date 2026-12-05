// Server-only business details, read from the environment so real bank
// details and addresses never live in the repository.
export function business() {
    const env = process.env;
    return {
        name: env.BUSINESS_NAME || 'StringBox',
        // Where new-booking alerts and contact-form messages go. Never shown to customers.
        // Comma-separated, so more than one person can get them (e.g. the owner and a helper).
        ownerEmails: (env.OWNER_EMAIL || 'owner@example.com').split(',').map((s) => s.trim()).filter(Boolean),
        // The address customers see: on /terms and /privacy, and as reply-to on their emails.
        contactEmail: env.CONTACT_EMAIL || (env.OWNER_EMAIL || 'owner@example.com').split(',')[0].trim(),
        fromEmail: env.FROM_EMAIL || 'StringBox <orders@example.com>',
        // The legal name behind the business, shown in the terms (required for UK distance selling).
        traderName: env.TRADER_NAME || '',
        postalAddress: (env.POSTAL_ADDRESS || 'StringBox|Address line 1|Town|POSTCODE').split('|'),
        dropoffInfo: env.DROPOFF_INFO || 'Drop-off address and opening hours to be confirmed.',
        // Null unless all three details are set: bank transfer is then simply not offered.
        bank: env.BANK_ACCOUNT_NAME && env.BANK_SORT_CODE && env.BANK_ACCOUNT_NUMBER
            ? { accountName: env.BANK_ACCOUNT_NAME, sortCode: env.BANK_SORT_CODE, accountNumber: env.BANK_ACCOUNT_NUMBER }
            : null,
    };
}

// 'upfront': the customer pays after booking and work starts once paid.
// 'when-ready': the customer pays once the racquet is strung, before it goes back.
export function paymentTiming() {
    return process.env.PAYMENT_TIMING === 'when-ready' ? 'when-ready' : 'upfront';
}

export function bankEnabled() {
    return Boolean(business().bank);
}

// How a customer can pay online, as words for the site and emails: 'by card or bank transfer', 'by card', ...
// Drop-off customers can always pay in cash as well.
export function payWords(card, bank) {
    if (card && bank) return 'by card or bank transfer';
    if (card) return 'by card';
    if (bank) return 'by bank transfer';
    return 'in person';
}

export function siteUrl(req) {
    if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, '');
    const proto = req.headers['x-forwarded-proto'] || 'http';
    return proto + '://' + req.headers.host;
}
