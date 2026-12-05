import React, { useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import Footer from '@/components/globals/footer';
import Header_global from '@/components/globals/headerGlobal';
import { StatusPill, PaidPill, formatDate, formatDay } from '@/components/order/ui';
import { STRINGS, formatPence, timeline } from '@/lib/pricing';
import { getOrder, markPaid, ValidationError } from '@/lib/orders';
import { business, paymentTiming, siteUrl } from '@/lib/business';
import { cardEnabled, getStripe, sessionPaysOrder } from '@/lib/stripe';
import { sendStatusEmails } from '@/lib/email';

const TRACKING_PAGES = {
    'Royal Mail': 'https://www.royalmail.com/track-your-item',
    Evri: 'https://www.evri.com/track-a-parcel',
};

export async function getServerSideProps({ params, query, req, res }) {
    let order = await getOrder(params.ref);
    // The private token in the link is what lets a customer see their order.
    if (!order || !query.t || query.t !== order.token) return { notFound: true };
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('Referrer-Policy', 'no-referrer');

    // Back from Stripe: confirm the payment with Stripe itself, then show a clean address.
    if (query.session_id && cardEnabled()) {
        if (!order.paid_at) {
            try {
                const session = await getStripe().checkout.sessions.retrieve(String(query.session_id));
                if (sessionPaysOrder(session, order)) {
                    const paid = await markPaid(order.ref, 'card');
                    if (paid) await sendStatusEmails(paid, siteUrl(req), 'paid');
                }
            } catch (err) {
                if (!(err instanceof ValidationError)) console.error('Could not confirm card payment', err && err.message);
            }
        }
        return { redirect: { destination: '/order/' + order.ref + '?t=' + order.token + '&paid=1', permanent: false } };
    }
    const b = business();
    const timing = paymentTiming();
    const paymentDue = !order.paid_at && order.status !== 'cancelled' && (timing === 'upfront' || order.status === 'strung' || order.status === 'returned');
    const string = STRINGS.find((s) => s.id === order.string_type);
    return {
        props: {
            timing,
            steps: timeline(order, timing),
            paymentDue,
            card: paymentDue && cardEnabled(),
            token: order.token,
            justPaid: Boolean(query.paid) && Boolean(order.paid_at),
            cancelledPayment: Boolean(query.cancelled) && !order.paid_at,
            bank: paymentDue ? b.bank : null,
            payable: paymentDue && (cardEnabled() || Boolean(b.bank)),
            postalAddress: b.postalAddress,
            dropoffInfo: b.dropoffInfo,
            order: {
                ref: order.ref, status: order.status, paid: Boolean(order.paid_at), paidVia: order.paid_via || '', name: order.name, method: order.method,
                racquets: order.racquets, racquetModel: order.racquet_model || '', stringLabel: string ? string.label : order.string_type,
                tension: order.tension, pattern: order.pattern, notes: order.notes || '',
                stringPence: order.string_pence, postagePence: order.postage_pence, totalPence: order.total_pence,
                promoCode: order.promo_code || '', discountPence: order.discount_pence || 0,
                scheduledDate: order.scheduled_date || '', multiDiscountPence: order.multi_discount_pence || 0,
                address: [order.address_line1, order.address_line2, order.city, order.postcode].filter(Boolean),
                courier: order.courier || '', trackingNumber: order.tracking_number || '',
            },
        },
    };
}

function nextStepText(order, timing) {
    if (order.status === 'cancelled') return 'This booking has been cancelled.';
    if (order.status === 'booked') {
        return order.method === 'post'
            ? 'Post your racquet to the address below. We will email you when it arrives.'
            : 'Bring your racquet in. We will email you when it is ready.';
    }
    if (order.status === 'received') {
        if (!order.paid && timing === 'upfront') return 'Your racquet has arrived. We will start stringing as soon as your payment shows.';
        return 'Your racquet has arrived and is in the queue for stringing.';
    }
    if (order.status === 'strung') {
        if (!order.paid) return order.method === 'post' ? 'Your racquet is strung. Pay below and we will post it back.' : 'Your racquet is strung. Pay below, or when you collect it.';
        return order.method === 'post' ? 'Your racquet is strung and will be posted back shortly.' : 'Your racquet is strung and ready to collect.';
    }
    return order.method === 'post' ? 'Your racquet is on its way back to you.' : 'Your racquet has been collected. Enjoy the fresh strings.';
}

function PayByCard({ order, token }) {
    const [busy, setBusy] = useState(false);
    const [failure, setFailure] = useState('');
    const pay = async () => {
        setBusy(true);
        setFailure('');
        try {
            const res = await fetch('/api/orders/' + order.ref + '/checkout', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ t: token }),
            });
            const data = await res.json();
            if (res.ok && data.url) {
                window.location.assign(data.url);
                return;
            }
            setFailure(data.error || 'Could not start the card payment.');
        } catch (err) {
            setFailure('Could not reach the server. Please try again.');
        }
        setBusy(false);
    };
    return (
        <div>
            <button type="button" onClick={pay} disabled={busy} className="mt-4 px-6 py-3 bg-clay-red text-white font-bold rounded-md hover:opacity-90 disabled:opacity-50">
                {busy ? 'Opening secure checkout…' : 'Pay ' + formatPence(order.totalPence) + ' by card'}
            </button>
            <p className="text-sm text-gray-600 mt-2">You pay on the secure Stripe checkout page. We never see or store your card details.</p>
            {failure && <p className="text-clay-red font-bold mt-2" role="alert">{failure}</p>}
        </div>
    );
}

export default function OrderPage({ order, steps, timing, paymentDue, payable, card, token, justPaid, cancelledPayment, bank, postalAddress, dropoffInfo }) {
    const trackingPage = TRACKING_PAGES[order.courier];
    return (
        <main className="font-karla">
            <Head>
                <title>{'Order ' + order.ref + ' | StringBox'}</title>
                <meta name="robots" content="noindex" />
            </Head>
            <Header_global />
            <div className="min-h-screen bg-gray-100 pt-28 pb-16 px-4">
                <div className="max-w-3xl mx-auto space-y-6">
                    <section className="bg-white shadow-lg p-8 max-sm:p-5">
                        <p className="text-sm uppercase tracking-widest text-gray-500">Order reference</p>
                        <div className="flex flex-wrap items-center gap-3 mt-1">
                            <h1 className="text-4xl font-hiraKakuW8 font-bold text-midnight-blue">{order.ref}</h1>
                            <StatusPill status={order.status} />
                            {order.status !== 'cancelled' && <PaidPill paid={order.paid} />}
                        </div>
                        <p className="mt-4 text-lg">{nextStepText(order, timing)}</p>
                        {order.scheduledDate && (order.status === 'booked' || order.status === 'received') && (
                            <p className="mt-2 font-bold text-midnight-blue">
                                {order.status === 'booked' ? 'Your drop-off day: ' : 'Booked in for stringing: '}{formatDay(order.scheduledDate)}
                            </p>
                        )}
                        <p className="mt-2 text-sm text-gray-600">Bookmark this page. It updates as your racquet moves, and the same link is in every email we send you.</p>
                    </section>

                    {order.status !== 'cancelled' && (
                        <section className="bg-white shadow-lg p-8 max-sm:p-5">
                            <h2 className="text-lg font-bold text-midnight-blue mb-4">Progress</h2>
                            <ol className="grid grid-cols-5 gap-2 max-sm:grid-cols-1">
                                {steps.map((step, i) => (
                                    <li key={step.key} className={'border-t-4 pt-3 max-sm:border-t-0 max-sm:border-l-4 max-sm:pl-3 max-sm:pt-0 ' + (step.at ? 'border-grass-green' : 'border-gray-200')}>
                                        <span className={'block font-bold ' + (step.at ? 'text-black' : 'text-gray-400')}>{(i + 1) + '. ' + step.label}</span>
                                        <span className="block text-sm text-gray-600">{step.at ? formatDate(step.at) : 'Waiting'}</span>
                                    </li>
                                ))}
                            </ol>
                        </section>
                    )}

                    {justPaid && (
                        <section className="bg-white shadow-lg p-8 max-sm:p-5 border-l-8 border-grass-green" role="status">
                            <h2 className="text-lg font-bold text-midnight-blue">Payment received, thank you</h2>
                            <p className="mt-2">We have your payment of {formatPence(order.totalPence)}. A receipt is on its way to your email.</p>
                        </section>
                    )}

                    {payable && (
                        <section className="bg-white shadow-lg p-8 max-sm:p-5 border-l-8 border-clay-red">
                            {card && (
                                <div className={bank ? 'mb-8 pb-8 border-b border-gray-200' : ''}>
                                    <h2 className="text-lg font-bold text-midnight-blue">Pay {formatPence(order.totalPence)} now</h2>
                                    {cancelledPayment && <p className="mt-2 text-clay-red font-bold" role="status">The card payment was not completed. You have not been charged.</p>}
                                    <PayByCard order={order} token={token} />
                                </div>
                            )}
                            {bank && (
                                <>
                                    <h2 className="text-lg font-bold text-midnight-blue">{card ? 'Or pay by bank transfer' : 'Pay ' + formatPence(order.totalPence) + ' by bank transfer'}</h2>
                                    <dl className="grid grid-cols-2 gap-x-6 gap-y-2 mt-4 max-w-md">
                                        <dt className="text-gray-600">Account name</dt><dd className="font-bold">{bank.accountName}</dd>
                                        <dt className="text-gray-600">Sort code</dt><dd className="font-bold">{bank.sortCode}</dd>
                                        <dt className="text-gray-600">Account number</dt><dd className="font-bold">{bank.accountNumber}</dd>
                                        <dt className="text-gray-600">Payment reference</dt><dd className="font-bold">{order.ref}</dd>
                                    </dl>
                                    <p className="text-sm text-gray-600 mt-4">Use your order reference so we can match the payment. This page shows Paid once we have seen it, usually the same day.</p>
                                </>
                            )}
                            {order.method === 'dropoff' && <p className="text-sm text-gray-600 mt-4">You can also pay in cash in person.</p>}
                        </section>
                    )}

                    {order.status === 'booked' && (
                        <section className="bg-white shadow-lg p-8 max-sm:p-5">
                            {order.method === 'post' ? (
                                <>
                                    <h2 className="text-lg font-bold text-midnight-blue">Post your racquet to</h2>
                                    <address className="not-italic mt-3 font-bold leading-relaxed">{postalAddress.map((line) => <span key={line} className="block">{line}</span>)}</address>
                                    <ul className="list-disc list-outside ml-5 mt-4 text-gray-700 space-y-1">
                                        <li><Link href={'/slip/' + order.ref + '?t=' + token} className="font-bold underline text-midnight-blue">Print your booking slip</Link> and put it inside the parcel. No printer? A note with your reference <b>{order.ref}</b> and your name will do.</li>
                                        <li>Pad the head and handle, and use a tracked service.</li>
                                        <li>Sending your own string? Put it in the same parcel.</li>
                                    </ul>
                                </>
                            ) : (
                                <>
                                    <h2 className="text-lg font-bold text-midnight-blue">Drop your racquet off</h2>
                                    <p className="mt-3">{dropoffInfo}</p>
                                    <p className="mt-2 text-gray-700">Bring your <Link href={'/slip/' + order.ref + '?t=' + token} className="font-bold underline text-midnight-blue">booking slip</Link>, or quote your reference <b>{order.ref}</b> when you hand it over.</p>
                                </>
                            )}
                        </section>
                    )}

                    {order.status === 'returned' && order.method === 'post' && (
                        <section className="bg-white shadow-lg p-8 max-sm:p-5 border-l-8 border-grass-green">
                            <h2 className="text-lg font-bold text-midnight-blue">Return delivery</h2>
                            <p className="mt-3">Sent{order.courier && order.courier !== 'Other' ? ' with ' + order.courier : ''}.</p>
                            {order.trackingNumber
                                ? <p className="mt-1">Tracking number: <b className="select-all">{order.trackingNumber}</b></p>
                                : <p className="mt-1 text-gray-600">No tracking number was recorded for this parcel.</p>}
                            {order.trackingNumber && trackingPage && (
                                <p className="mt-3"><a href={trackingPage} target="_blank" rel="noopener noreferrer" className="text-midnight-blue font-bold underline">Track it on the {order.courier} website</a></p>
                            )}
                        </section>
                    )}

                    <section className="bg-white shadow-lg p-8 max-sm:p-5">
                        <h2 className="text-lg font-bold text-midnight-blue mb-4">Your order</h2>
                        <dl className="grid grid-cols-2 gap-x-6 gap-y-2">
                            <dt className="text-gray-600">Racquets</dt><dd>{order.racquets}{order.racquetModel ? ' (' + order.racquetModel + ')' : ''}</dd>
                            <dt className="text-gray-600">String</dt><dd>{order.stringLabel}</dd>
                            <dt className="text-gray-600">Tension</dt><dd>{order.tension} lbs</dd>
                            <dt className="text-gray-600">Pattern</dt><dd className="capitalize">{order.pattern}</dd>
                            {order.notes && <><dt className="text-gray-600">Notes</dt><dd>{order.notes}</dd></>}
                            <dt className="text-gray-600">Service</dt><dd>{order.method === 'post' ? 'By post' : 'Drop-off and collect'}</dd>
                            {order.address.length > 0 && <><dt className="text-gray-600">Return address</dt><dd>{order.address.join(', ')}</dd></>}
                            <dt className="text-gray-600">Restring</dt><dd>{formatPence(order.stringPence)}</dd>
                            {order.postagePence > 0 && <><dt className="text-gray-600">Return postage</dt><dd>{formatPence(order.postagePence)}</dd></>}
                            {order.multiDiscountPence > 0 && <><dt className="text-gray-600">Multi-racquet discount</dt><dd>-{formatPence(order.multiDiscountPence)}</dd></>}
                            {order.discountPence > 0 && <><dt className="text-gray-600">Discount ({order.promoCode})</dt><dd>-{formatPence(order.discountPence)}</dd></>}
                            <dt className="font-bold">Total</dt><dd className="font-bold">{formatPence(order.totalPence)}</dd>
                        </dl>
                        <p className="mt-6 text-sm text-gray-600">Something wrong? <Link href="/#contact" className="underline">Get in touch</Link> and quote {order.ref}.</p>
                    </section>
                </div>
            </div>
            <Footer />
        </main>
    );
}
