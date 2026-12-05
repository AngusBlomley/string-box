/** @type {import('next').NextConfig} */
const nextConfig = {
    // Cloudflare's free plan has no image optimisation; the images are already sized for the web.
    images: { unoptimized: true },
    // Keep a preview deployment out of search engines.
    async headers() {
        if (process.env.NEXT_PUBLIC_DEMO !== '1') return [];
        return [{ source: '/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] }];
    },
};

export default nextConfig;
