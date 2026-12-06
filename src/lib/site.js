// Public site address, used for canonical links, Open Graph tags and the sitemap.
// A constant (not SITE_URL from the env) so the server and the browser render the same tags.
export const SITE_URL = 'https://stringbox.co.uk';
export const SITE_NAME = 'StringBox';
export const DEFAULT_IMAGE = '/images/og.png';
export const GOOGLE_SITE_VERIFICATION = 'Jg6hkeW8uYbbL25xD_WP795igFT4j_LiKN4e6wfTzZ0';

// JSON for a <script type="application/ld+json">, with "<" escaped so it cannot close the tag.
export function jsonLdString(data) {
    return JSON.stringify(data).replace(/</g, '\\u003c');
}
