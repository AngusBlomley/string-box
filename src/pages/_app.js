import '../app/globals.css';
import Head from 'next/head';
import { GOOGLE_SITE_VERIFICATION } from '@/lib/site';
import AwayNotice from '@/components/globals/awayNotice';

export default function MyApp({ Component, pageProps }) {
    return (
        <>
            <Head>
                <title key="title">StringBox | Racquet restringing by post or drop-off</title>
                <meta key="description" name="description" content="Hand-strung tennis racquets with 40 years of experience. Book online, post or drop off your racquet, and track it until it is back with you." />
                <meta name="google-site-verification" content={GOOGLE_SITE_VERIFICATION} />
                <meta name="viewport" content="width=device-width, initial-scale=1" />
                <link rel="icon" href="/favicon.ico" sizes="48x48" />
                <link rel="icon" href="/icon.svg" type="image/svg+xml" />
                <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
                <meta name="theme-color" content="#2A3756" />
            </Head>
            <Component {...pageProps} />
            <AwayNotice />
            {process.env.NEXT_PUBLIC_DEMO === '1' && (
                <div className="print:hidden fixed bottom-0 inset-x-0 z-50 bg-clay-red text-white text-center text-sm font-karla px-4 py-2 shadow-lg">
                    Preview only. StringBox is not open yet and card payments are in test mode, so no real money is taken.
                </div>
            )}
        </>
    );
}
