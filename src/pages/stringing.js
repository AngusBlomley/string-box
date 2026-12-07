import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Footer from '@/components/globals/footer';
import Header_global from '@/components/globals/headerGlobal';
import Seo from '@/components/globals/seo';
import { Field, inputClass, labelClass, buttonClass, formatDay } from '@/components/order/ui';
import { STRINGS, PATTERNS, MAX_RACQUETS, MIN_TENSION, MAX_TENSION, quote, formatPence, multiRacquetOffer } from '@/lib/pricing';
import { bankEnabled, paymentTiming, payWords } from '@/lib/business';
import { cardEnabled } from '@/lib/stripe';
import { HEARD_FROM } from '@/lib/heardFrom';
import { longDay, postFrom } from '@/lib/away';

export async function getServerSideProps() {
    return { props: { timing: paymentTiming(), card: cardEnabled(), bank: bankEnabled() } };
}

const EMPTY = {
    racquets: '1', racquetModel: '', stringType: STRINGS[0].id, tension: '52', pattern: 'standard', notes: '',
    method: 'post', addressLine1: '', addressLine2: '', city: '', postcode: '',
    name: '', email: '', phone: '', website: '', promoCode: '', dropoffDate: '', agree: false, marketing: false, heardFrom: '',
};

export default function Stringing({ timing, card, bank }) {
    const how = payWords(card, bank);
    const router = useRouter();
    const [form, setForm] = useState(EMPTY);
    const [errors, setErrors] = useState({});
    const [failure, setFailure] = useState('');
    const [sending, setSending] = useState(false);

    const set = (e) => setForm({ ...form, [e.target.name]: e.target.value });
    const racquets = Number.parseInt(form.racquets, 10) || 1;
    const price = quote(form.stringType, racquets, form.method);
    const offer = multiRacquetOffer();
    const [availability, setAvailability] = useState(null);

    // Which days have room depends on how many racquets are in the order.
    useEffect(() => {
        let live = true;
        fetch('/api/availability?racquets=' + racquets).then((r) => r.json()).then((data) => {
            if (!live) return;
            setAvailability(data);
            setForm((f) => {
                const chosen = data.days.find((d) => d.date === f.dropoffDate);
                return chosen && !chosen.full ? f : { ...f, dropoffDate: '' };
            });
        }).catch(() => {});
        return () => { live = false; };
    }, [racquets]);

    const [promo, setPromo] = useState(null);
    const [promoMessage, setPromoMessage] = useState('');

    // Re-check the code whenever the order it applies to changes.
    useEffect(() => {
        if (!promo) return;
        let live = true;
        fetch('/api/promo', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ code: promo.code, stringType: form.stringType, racquets: form.racquets, method: form.method }),
        }).then((r) => (r.ok ? r.json() : null)).then((data) => {
            if (live && data) setPromo(data);
        }).catch(() => {});
        return () => { live = false; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [form.stringType, form.racquets, form.method]);

    const applyCode = async () => {
        setPromoMessage('');
        if (!form.promoCode.trim()) return;
        try {
            const res = await fetch('/api/promo', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ code: form.promoCode, stringType: form.stringType, racquets: form.racquets, method: form.method }),
            });
            const data = await res.json();
            if (res.ok) {
                setPromo(data);
                setPromoMessage('');
            } else {
                setPromo(null);
                setPromoMessage(data.error || 'That code is not valid.');
            }
        } catch (err) {
            setPromoMessage('Could not check the code. Please try again.');
        }
    };

    const removeCode = () => {
        setPromo(null);
        setPromoMessage('');
        setForm({ ...form, promoCode: '' });
    };
    const discountPence = promo ? promo.discountPence : 0;

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSending(true);
        setErrors({});
        setFailure('');
        try {
            const res = await fetch('/api/orders', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...form, promoCode: promo ? promo.code : '' }),
            });
            const data = await res.json();
            if (res.ok && data.url) {
                router.push(data.url);
                return;
            }
            setErrors(data.fields || {});
            setFailure(data.error || 'Something went wrong. Please try again.');
        } catch (err) {
            setFailure('Could not reach the server. Please check your connection and try again.');
        }
        setSending(false);
    };

    return (
        <main className="font-karla">
            <Seo
                title="Book a Racquet Restring Online | StringBox"
                description="Book a tennis racquet restring in two minutes. Choose your string and tension, pay by card, then post your racquet or drop it off in Donaghadee, County Down."
                path="/stringing"
            />
            <Header_global />
            <div className="min-h-screen bg-gray-100 pt-28 pb-16 px-4">
                <form onSubmit={handleSubmit} noValidate className="max-w-3xl mx-auto bg-white shadow-lg p-8 max-sm:p-5 space-y-8">
                    <div>
                        <h1 className="text-3xl font-hiraKakuW8 font-bold text-midnight-blue">Book a restring</h1>
                        <p className="text-gray-600 mt-2">
                            {timing === 'upfront'
                                ? 'Book here, then pay ' + (card ? 'securely ' : '') + how + '. We start work once your payment and racquet have both arrived.'
                                : 'Book here with nothing to pay now. You pay ' + how + ' once your racquet is strung.'}
                        </p>
                    </div>

                    <fieldset className="space-y-4">
                        <legend className="text-lg font-bold text-midnight-blue border-b-2 border-black w-full pb-2 mb-4">1. Your racquet</legend>
                        <div className="grid grid-cols-2 gap-4 max-sm:grid-cols-1">
                            <Field id="racquets" label="Number of racquets" error={errors.racquets}>
                                <select id="racquets" name="racquets" value={form.racquets} onChange={set} className={inputClass}>
                                    {Array.from({ length: MAX_RACQUETS }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>)}
                                </select>
                            </Field>
                            {offer && <p className="col-span-2 max-sm:col-span-1 text-sm text-grass-green font-bold -mb-2">{offer.percent}% off the restring price when you book {offer.minRacquets} or more racquets together.</p>}
                            <Field id="racquetModel" label="Racquet make and model (optional)">
                                <input id="racquetModel" name="racquetModel" value={form.racquetModel} onChange={set} className={inputClass} placeholder="e.g. Wilson Blade 98" />
                            </Field>
                            <Field id="stringType" label="String" error={errors.stringType}>
                                <select id="stringType" name="stringType" value={form.stringType} onChange={set} className={inputClass}>
                                    {STRINGS.map((s) => <option key={s.id} value={s.id}>{s.label} ({formatPence(s.pricePence)} per racquet)</option>)}
                                </select>
                            </Field>
                            <Field id="tension" label={'Tension in lbs (' + MIN_TENSION + ' to ' + MAX_TENSION + ')'} error={errors.tension}>
                                <input id="tension" name="tension" type="number" min={MIN_TENSION} max={MAX_TENSION} value={form.tension} onChange={set} className={inputClass} />
                            </Field>
                            <Field id="pattern" label="String pattern" error={errors.pattern}>
                                <select id="pattern" name="pattern" value={form.pattern} onChange={set} className={inputClass}>
                                    {PATTERNS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
                                </select>
                            </Field>
                        </div>
                        <Field id="notes" label="Notes (optional)">
                            <textarea id="notes" name="notes" rows="3" value={form.notes} onChange={set} className={inputClass} placeholder="Special requests, a specific string brand, different tensions for mains and crosses." />
                        </Field>
                    </fieldset>

                    <fieldset className="space-y-4">
                        <legend className="text-lg font-bold text-midnight-blue border-b-2 border-black w-full pb-2 mb-4">2. Getting it to us</legend>
                        <div className="grid grid-cols-2 gap-4 max-sm:grid-cols-1">
                            {[
                                { id: 'post', title: 'By post', text: 'You post it to us. We post it back, tracked.' },
                                { id: 'dropoff', title: 'Drop-off and collect', text: 'You bring it in and collect it when ready.' },
                            ].map((m) => (
                                <label key={m.id} htmlFor={'method-' + m.id} className={'border-2 rounded-md p-4 cursor-pointer ' + (form.method === m.id ? 'border-midnight-blue bg-off-white' : 'border-gray-200')}>
                                    <input id={'method-' + m.id} type="radio" name="method" value={m.id} checked={form.method === m.id} onChange={set} className="mr-2" />
                                    <span className="font-bold">{m.title}</span>
                                    <span className="block text-sm text-gray-600 mt-1">{m.text}</span>
                                </label>
                            ))}
                        </div>
                        {errors.method && <p className="text-sm text-clay-red" role="alert">{errors.method}</p>}
                        {form.method === 'dropoff' && (
                            <Field id="dropoffDate" label="Which day will you drop it off?" error={errors.dropoffDate}>
                                <select id="dropoffDate" name="dropoffDate" value={form.dropoffDate} onChange={set} className={inputClass + ' max-w-sm'}>
                                    <option value="">Choose a day</option>
                                    {(availability ? availability.days : []).map((d) => (
                                        <option key={d.date} value={d.date} disabled={d.full}>{formatDay(d.date) + (d.full ? ' (fully booked)' : '')}</option>
                                    ))}
                                </select>
                                <p className="text-sm text-gray-600 mt-2">We reserve a place for your racquet on the day you choose.</p>
                            </Field>
                        )}
                        {form.method === 'post' && availability && availability.awayUntil && (
                            <p className="bg-off-white border-l-4 border-midnight-blue px-4 py-3 text-sm">
                                {"We're away until " + longDay(availability.awayUntil) + '. Please post your racquet from ' + longDay(postFrom(availability.awayUntil)) + ' so it arrives when we are back. It will be strung within a few working days of that.'}
                            </p>
                        )}
                        {form.method === 'post' && availability && !availability.awayUntil && availability.turnaround && (
                            <p className="bg-off-white border-l-4 border-midnight-blue px-4 py-3 text-sm">
                                {availability.turnaround === 1
                                    ? 'We have room right now: a racquet arriving today would be strung on our next working day.'
                                    : 'Current queue: a racquet arriving today would be strung within about ' + availability.turnaround + ' working days.'}
                            </p>
                        )}
                        {form.method === 'post' && (
                            <div className="grid grid-cols-2 gap-4 max-sm:grid-cols-1">
                                <div className="col-span-2 max-sm:col-span-1"><p className={labelClass}>Where should we send your racquet back to?</p></div>
                                <Field id="addressLine1" label="Address line 1" error={errors.addressLine1}>
                                    <input id="addressLine1" name="addressLine1" autoComplete="address-line1" value={form.addressLine1} onChange={set} className={inputClass} />
                                </Field>
                                <Field id="addressLine2" label="Address line 2 (optional)">
                                    <input id="addressLine2" name="addressLine2" autoComplete="address-line2" value={form.addressLine2} onChange={set} className={inputClass} />
                                </Field>
                                <Field id="city" label="Town or city" error={errors.city}>
                                    <input id="city" name="city" autoComplete="address-level2" value={form.city} onChange={set} className={inputClass} />
                                </Field>
                                <Field id="postcode" label="Postcode" error={errors.postcode}>
                                    <input id="postcode" name="postcode" autoComplete="postal-code" value={form.postcode} onChange={set} className={inputClass} />
                                </Field>
                            </div>
                        )}
                    </fieldset>

                    <fieldset className="space-y-4">
                        <legend className="text-lg font-bold text-midnight-blue border-b-2 border-black w-full pb-2 mb-4">3. Your details</legend>
                        <div className="grid grid-cols-2 gap-4 max-sm:grid-cols-1">
                            <Field id="name" label="Name" error={errors.name}>
                                <input id="name" name="name" autoComplete="name" value={form.name} onChange={set} className={inputClass} />
                            </Field>
                            <Field id="email" label="Email" error={errors.email}>
                                <input id="email" name="email" type="email" autoComplete="email" value={form.email} onChange={set} className={inputClass} />
                            </Field>
                            <Field id="phone" label="Phone (optional)">
                                <input id="phone" name="phone" type="tel" autoComplete="tel" value={form.phone} onChange={set} className={inputClass} />
                            </Field>
                        </div>
                        <div className="hidden" aria-hidden="true">
                            <label htmlFor="website">Leave this empty</label>
                            <input id="website" name="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={set} />
                        </div>
                    </fieldset>

                    <div>
                        <label htmlFor="promoCode" className={labelClass}>Promo code (optional)</label>
                        {promo ? (
                            <p className="mt-1">
                                <b>{promo.code}</b> applied. <button type="button" onClick={removeCode} className="underline text-gray-600">Remove</button>
                            </p>
                        ) : (
                            <div className="flex gap-3 mt-1 max-w-sm">
                                <input id="promoCode" name="promoCode" value={form.promoCode} onChange={set} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); applyCode(); } }} className={inputClass + ' !mt-0 uppercase'} autoComplete="off" />
                                <button type="button" onClick={applyCode} className="px-4 py-2 border-2 border-midnight-blue text-midnight-blue font-bold rounded-md hover:bg-midnight-blue hover:text-white">Apply</button>
                            </div>
                        )}
                        {(promoMessage || errors.promoCode) && <p className="text-sm text-clay-red mt-1" role="alert">{promoMessage || errors.promoCode}</p>}
                    </div>

                    <div>
                        <label htmlFor="heardFrom" className={labelClass}>How did you hear about us? (optional)</label>
                        <select id="heardFrom" name="heardFrom" value={form.heardFrom} onChange={set} className={inputClass + ' max-w-sm'}>
                            <option value="">Choose one</option>
                            {HEARD_FROM.map((h) => <option key={h.id} value={h.id}>{h.label}</option>)}
                        </select>
                    </div>

                    <div className="bg-off-white border border-gray-200 rounded-md p-5">
                        <div className="flex justify-between"><span>Restring × {racquets}</span><span>{formatPence(price.stringPence)}</span></div>
                        {price.postagePence > 0 && <div className="flex justify-between mt-1"><span>Return postage</span><span>{formatPence(price.postagePence)}</span></div>}
                        {price.multiDiscountPence > 0 && <div className="flex justify-between mt-1 text-grass-green font-bold"><span>Multi-racquet discount</span><span>-{formatPence(price.multiDiscountPence)}</span></div>}
                        {promo && <div className="flex justify-between mt-1 text-grass-green font-bold"><span>Discount ({promo.code})</span><span>-{formatPence(discountPence)}</span></div>}
                        <div className="flex justify-between mt-3 pt-3 border-t border-gray-300 font-bold text-lg"><span>Total</span><span>{formatPence(price.totalPence - discountPence)}</span></div>
                        <p className="text-sm text-gray-600 mt-2">
                            {timing === 'upfront'
                                ? (card ? 'You pay on the next step, ' + how + '.' : bank ? 'Pay by bank transfer after booking. We send you the account details straight away.' : 'You pay when you hand over your racquet.')
                                : 'Nothing to pay now. Pay ' + how + ' when your racquet is ready.'}
                            {form.method === 'post' && ' The cost of posting your racquet to us is not included.'}
                        </p>
                    </div>

                    {failure && <p className="text-clay-red font-bold" role="alert">{failure}</p>}
                    <div>
                        <label htmlFor="agree" className="flex gap-3 items-start text-sm cursor-pointer">
                            <input id="agree" name="agree" type="checkbox" checked={form.agree} onChange={(e) => setForm({ ...form, agree: e.target.checked })} className="mt-1 h-4 w-4 shrink-0" />
                            <span>I agree to the <a href="/terms" target="_blank" rel="noopener" className="underline">terms of service</a>, and I ask you to restring my racquet as soon as it arrives. I understand that once it is strung I can no longer cancel.</span>
                        </label>
                        {errors.agree && <p className="text-sm text-clay-red mt-1" role="alert">{errors.agree}</p>}
                        <label htmlFor="marketing" className="flex gap-3 items-start text-sm cursor-pointer mt-3">
                            <input id="marketing" name="marketing" type="checkbox" checked={form.marketing} onChange={(e) => setForm({ ...form, marketing: e.target.checked })} className="mt-1 h-4 w-4 shrink-0" />
                            <span>Email me a reminder when my strings are due, and the occasional offer. You can unsubscribe at any time. (Optional)</span>
                        </label>
                        <p className="text-sm text-gray-600 mt-2">Our <a href="/privacy" target="_blank" rel="noopener" className="underline">privacy notice</a> explains how we use your details.</p>
                    </div>
                    <button type="submit" disabled={sending} className={buttonClass + ' w-full'}>{sending ? 'Booking…' : (card && timing === 'upfront' ? 'Book and continue to payment' : 'Book my restring')}</button>
                </form>
            </div>
            <Footer />
        </main>
    );
}
