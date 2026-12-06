import Head from 'next/head';
import { SITE_URL, SITE_NAME, DEFAULT_IMAGE, jsonLdString } from '@/lib/site';

// Per-page title, description, canonical link and share tags. The keys replace the defaults in _app.js.
export default function Seo({ title, description, path = '/', image = DEFAULT_IMAGE, type = 'website', noindex = false, jsonLd }) {
    const url = SITE_URL + path;
    const img = image.startsWith('http') ? image : SITE_URL + image;
    return (
        <Head>
            <title key="title">{title}</title>
            <meta key="description" name="description" content={description} />
            {noindex ? <meta key="robots" name="robots" content="noindex" /> : <link key="canonical" rel="canonical" href={url} />}
            <meta key="og:type" property="og:type" content={type} />
            <meta key="og:title" property="og:title" content={title} />
            <meta key="og:description" property="og:description" content={description} />
            <meta key="og:url" property="og:url" content={url} />
            <meta key="og:image" property="og:image" content={img} />
            <meta key="og:image:width" property="og:image:width" content="1200" />
            <meta key="og:image:height" property="og:image:height" content="630" />
            <meta key="og:site_name" property="og:site_name" content={SITE_NAME} />
            <meta key="og:locale" property="og:locale" content="en_GB" />
            <meta key="twitter:card" name="twitter:card" content="summary_large_image" />
            {jsonLd && <script key="jsonld" type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(jsonLd) }} />}
        </Head>
    );
}
