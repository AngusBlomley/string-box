import React, { useState } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { Field, inputClass, buttonClass } from '@/components/order/ui';

export default function AdminLogin() {
    const router = useRouter();
    const [password, setPassword] = useState('');
    const [failure, setFailure] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setFailure('');
        const res = await fetch('/api/admin/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ password }),
        });
        if (res.ok) {
            // Back to the scanned order, if the sign-in came from a booking slip.
            const next = typeof router.query.next === 'string' && /^\/admin(\?|$)/.test(router.query.next) ? router.query.next : '/admin';
            router.push(next);
            return;
        }
        const data = await res.json().catch(() => ({}));
        setFailure(data.error || 'Could not sign in.');
    };

    return (
        <main className="font-karla min-h-screen bg-gray-100 flex items-center justify-center px-4">
            <Head><title>Order board sign in | StringBox</title><meta name="robots" content="noindex" /></Head>
            <form onSubmit={handleSubmit} className="w-full max-w-sm bg-white shadow-lg p-8 space-y-4">
                <h1 className="text-2xl font-hiraKakuW8 font-bold text-midnight-blue">Order board</h1>
                <Field id="password" label="Password">
                    <input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} required />
                </Field>
                {failure && <p className="text-clay-red font-bold" role="alert">{failure}</p>}
                <button type="submit" className={buttonClass + ' w-full'}>Sign in</button>
            </form>
        </main>
    );
}
