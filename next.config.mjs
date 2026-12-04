/** @type {import('next').NextConfig} */
const nextConfig = {
    // Keep a preview deployment out of search engines.
    async headers() {
        if (process.env.NEXT_PUBLIC_DEMO !== '1') return [];
        return [{ source: '/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] }];
    },
};

export default nextConfig;
