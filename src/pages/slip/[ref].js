import React from 'react';
import Head from 'next/head';
import QRCode from 'qrcode';
import { formatDay } from '@/components/order/ui';
import { STRINGS } from '@/lib/pricing';
import { getOrder } from '@/lib/orders';
import { business, siteUrl } from '@/lib/business';

// A printable slip that goes in the parcel or comes with a drop-off. Its QR
// code opens the order on the order board, so the owner can scan it with a
// phone camera and mark the racquet received. The slip then stays with the
// racquet as the job sheet, so it carries the string and tension.
export async function getServerSideProps({ params, query, req, res }) {
    const order = await getOrder(params.ref);
    if (!order || !query.t || query.t !== order.token) return { notFound: true };
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('Referrer-Policy', 'no-referrer');
    // The QR holds only the board address and the reference; the board needs a sign-in.
    const qr = await QRCode.toString(siteUrl(req) + '/admin?order=' + order.ref, { type: 'svg', margin: 0, errorCorrectionLevel: 'M' });
    const string = STRINGS.find((s) => s.id === order.string_type);
    return {
        props: {
            qr,
            businessName: business().name,
            trackUrl: '/order/' + order.ref + '?t=' + order.token,
            order: {
                ref: order.ref, name: order.name, method: order.method, status: order.status,
                racquets: order.racquets, racquetModel: order.racquet_model || '', stringLabel: string ? string.label : order.string_type,
                tension: order.tension, pattern: order.pattern, notes: order.notes || '', scheduledDate: order.scheduled_date || '',
                postcode: order.postcode || '',
            },
        },
    };
}

function Row({ label, children }) {
    return (
        <>
            <dt className="text-gray-600">{label}</dt>
            <dd className="font-bold">{children}</dd>
        </>
    );
}

export default function Slip({ qr, businessName, trackUrl, order }) {
    const post = order.method === 'post';
    return (
        <main className="font-karla min-h-screen bg-gray-100 print:bg-white px-4 py-8 print:p-0">
            <Head>
                <title>{'Booking slip ' + order.ref + ' | ' + businessName}</title>
                <meta name="robots" content="noindex" />
            </Head>
            <div className="max-w-xl mx-auto">
                <div className="print:hidden mb-6 space-y-3">
                    <h1 className="text-3xl font-hiraKakuW8 font-bold text-midnight-blue">Your booking slip</h1>
                    <p>{post
                        ? 'Print this slip and put it in the parcel with your racquet.'
                        : 'Print this slip and bring it with your racquet' + (order.scheduledDate ? ' on ' + formatDay(order.scheduledDate) : '') + '.'}
                        {' '}It tells us whose racquet it is and how to string it.</p>
                    <p className="text-sm text-gray-600">No printer? Write <b>{order.ref}</b> and your name on a piece of paper instead{post ? ' and put it in the parcel' : ', or just quote the reference'}.</p>
                    <div className="flex gap-3">
                        <button type="button" onClick={() => window.print()} className="px-5 py-3 bg-midnight-blue text-white font-bold rounded-md hover:opacity-90">Print slip</button>
                        <a href={trackUrl} className="px-5 py-3 border-2 border-midnight-blue text-midnight-blue font-bold rounded-md">Back to my order</a>
                    </div>
                </div>

                <section className="bg-white border-2 border-dashed border-gray-400 p-6 print:border-black" aria-label="Booking slip">
                    <div className="flex items-start gap-6">
                        <div className="flex-1 min-w-0">
                            <p className="text-sm uppercase tracking-widest text-gray-600">{businessName} booking</p>
                            <p className="text-4xl font-hiraKakuW8 font-bold text-midnight-blue print:text-black mt-1 break-all">{order.ref}</p>
                            <p className="text-lg mt-1">{order.name}{order.postcode ? ', ' + order.postcode : ''}</p>
                            <p className="text-gray-700 mt-1">{post ? 'By post, to be posted back' : 'Drop-off and collect' + (order.scheduledDate ? ', ' + formatDay(order.scheduledDate) : '')}</p>
                        </div>
                        <div className="w-28 shrink-0 text-center">
                            <div className="w-28 h-28 [&>svg]:w-full [&>svg]:h-full" dangerouslySetInnerHTML={{ __html: qr }} />
                            <p className="text-[10px] leading-tight text-gray-600 mt-1">For {businessName}: scan to check in</p>
                        </div>
                    </div>
                    <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 mt-5 pt-4 border-t border-gray-300 text-lg">
                        <Row label="Racquets">{order.racquets}{order.racquetModel ? ' (' + order.racquetModel + ')' : ''}</Row>
                        <Row label="String">{order.stringLabel}</Row>
                        <Row label="Tension">{order.tension} lbs</Row>
                        <Row label="Pattern"><span className="capitalize">{order.pattern}</span></Row>
                        {order.notes && <Row label="Notes"><span className="font-normal">{order.notes}</span></Row>}
                    </dl>
                </section>
            </div>
        </main>
    );
}
