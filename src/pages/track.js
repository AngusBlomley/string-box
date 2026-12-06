import React, { useState } from 'react';
import { useRouter } from 'next/router';
import Footer from '@/components/globals/footer';
import Header_global from '@/components/globals/headerGlobal';
import Seo from '@/components/globals/seo';
import { Field, inputClass, buttonClass } from '@/components/order/ui';

export default function Track() {
    const router = useRouter();
    const [form, setForm] = useState({ ref: '', email: '' });
    const [failure, setFailure] = useState('');
    const [sending, setSending] = useState(false);
    const set = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSending(true);
        setFailure('');
        try {
            const res = await fetch('/api/orders/find', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(form),
            });
            const data = await res.json();
            if (res.ok && data.url) {
                router.push(data.url);
                return;
            }
            setFailure(data.error || 'Something went wrong. Please try again.');
        } catch (err) {
            setFailure('Could not reach the server. Please try again.');
        }
        setSending(false);
    };

    return (
        <main className="font-karla">
            <Seo title="Track My Order | StringBox" description="Check where your racquet is: enter your StringBox order reference and email to see when it arrived, when it was strung and when it is on its way back." path="/track" />
            <Header_global />
            <div className="min-h-screen bg-gray-100 pt-28 pb-16 px-4">
                <form onSubmit={handleSubmit} className="max-w-md mx-auto bg-white shadow-lg p-8 max-sm:p-5 space-y-4">
                    <h1 className="text-3xl font-hiraKakuW8 font-bold text-midnight-blue">Track my order</h1>
                    <p className="text-gray-600">Enter the reference from your booking email and the email address you booked with.</p>
                    <Field id="ref" label="Order reference">
                        <input id="ref" name="ref" value={form.ref} onChange={set} className={inputClass + ' uppercase'} placeholder="SB-XXXXX" required />
                    </Field>
                    <Field id="email" label="Email">
                        <input id="email" name="email" type="email" autoComplete="email" value={form.email} onChange={set} className={inputClass} required />
                    </Field>
                    {failure && <p className="text-clay-red font-bold" role="alert">{failure}</p>}
                    <button type="submit" disabled={sending} className={buttonClass + ' w-full'}>{sending ? 'Looking…' : 'Find my order'}</button>
                </form>
            </div>
            <Footer />
        </main>
    );
}
