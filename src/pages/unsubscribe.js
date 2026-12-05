import React, { useState } from 'react';
import Head from 'next/head';
import Footer from '@/components/globals/footer';
import Header_global from '@/components/globals/headerGlobal';
import { buttonClass } from '@/components/order/ui';
import { isUnsubscribed, orderForLink } from '@/lib/marketing';

// Asks before unsubscribing: mail scanners open links, so opening this page does nothing by itself.
export async function getServerSideProps({ query, res }) {
    res.setHeader('Cache-Control', 'private, no-store');
    const order = await orderForLink(query.ref, query.t);
    if (!order) return { props: { valid: false } };
    return { props: { valid: true, orderRef: order.ref, t: String(query.t), email: order.email, already: await isUnsubscribed(order.email) } };
}

export default function Unsubscribe({ valid, orderRef, t, email, already }) {
    const [done, setDone] = useState(already || false);
    const [failure, setFailure] = useState('');
    const [sending, setSending] = useState(false);

    const confirm = async () => {
        setSending(true);
        setFailure('');
        try {
            const res = await fetch('/api/unsubscribe', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ref: orderRef, t }),
            });
            if (res.ok) setDone(true);
            else setFailure((await res.json()).error || 'Something went wrong. Please try again.');
        } catch (err) {
            setFailure('Could not reach the server. Please try again.');
        }
        setSending(false);
    };

    return (
        <main className="font-karla">
            <Head><title>Unsubscribe | StringBox</title><meta name="robots" content="noindex" /></Head>
            <Header_global />
            <div className="min-h-screen bg-gray-100 pt-28 pb-16 px-4">
                <div className="max-w-md mx-auto bg-white shadow-lg p-8 max-sm:p-5 space-y-4">
                    <h1 className="text-3xl font-hiraKakuW8 font-bold text-midnight-blue">Unsubscribe</h1>
                    {!valid && <p className="text-gray-700">That unsubscribe link is not valid. Please use the link from your most recent email, or reply to it and we will take you off the list.</p>}
                    {valid && done && <p className="text-gray-700">Done. <b>{email}</b> will not get any more reminders or offers. You will still get emails about any order you book.</p>}
                    {valid && !done && (
                        <>
                            <p className="text-gray-700">Stop restring reminders and offers to <b>{email}</b>? You will still get emails about any order you book.</p>
                            {failure && <p className="text-clay-red font-bold" role="alert">{failure}</p>}
                            <button type="button" onClick={confirm} disabled={sending} className={buttonClass + ' w-full'}>{sending ? 'Unsubscribing…' : 'Unsubscribe'}</button>
                        </>
                    )}
                </div>
            </div>
            <Footer />
        </main>
    );
}
