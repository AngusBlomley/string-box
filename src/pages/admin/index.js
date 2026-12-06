import React, { useState, useEffect } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { StatusPill, PaidPill, formatDate, formatDay, inputClass } from '@/components/order/ui';
import { STRINGS, STATUS_LABELS, formatPence } from '@/lib/pricing';
import { isAdmin } from '@/lib/adminAuth';
import { listOrders, nextStatus, COURIERS } from '@/lib/orders';
import { paymentTiming } from '@/lib/business';
import { upcomingDays, today } from '@/lib/schedule';
import { heardFromLabel } from '@/lib/heardFrom';

export async function getServerSideProps({ req, res, query, resolvedUrl }) {
    if (!isAdmin(req)) return { redirect: { destination: '/admin/login' + (query.order ? '?next=' + encodeURIComponent(resolvedUrl) : ''), permanent: false } };
    res.setHeader('Cache-Control', 'private, no-store');
    const timing = paymentTiming();
    const gate = timing === 'upfront' ? 'strung' : 'returned';
    const orders = (await listOrders()).map((o) => {
        const string = STRINGS.find((s) => s.id === o.string_type);
        const next = nextStatus(o.status);
        return {
            ref: o.ref, token: o.token, status: o.status, paid: Boolean(o.paid_at), createdAt: o.created_at, updatedAt: o.updated_at,
            name: o.name, email: o.email, phone: o.phone || '', method: o.method,
            address: [o.address_line1, o.address_line2, o.city, o.postcode].filter(Boolean),
            racquets: o.racquets, racquetModel: o.racquet_model || '', stringLabel: string ? string.label : o.string_type,
            tension: o.tension, pattern: o.pattern, notes: o.notes || '', totalPence: o.total_pence, promoCode: o.promo_code || '', scheduledDate: o.scheduled_date || '', paidVia: o.paid_via || '', heardFrom: heardFromLabel(o.heard_from),
            courier: o.courier || '', trackingNumber: o.tracking_number || '',
            next: o.status === 'cancelled' ? null : next,
            blocked: Boolean(next) && next === gate && !o.paid_at,
        };
    });
    const week = (await upcomingDays(10)).map((d) => ({ date: d.date, used: d.used, capacity: d.capacity }));
    // Set when a booking slip's QR code was scanned: the board opens on that one order.
    const focus = query.order ? String(query.order).trim().toUpperCase().slice(0, 12) : '';
    return { props: { orders, couriers: COURIERS, timing, week, today: today(), showOutbox: !process.env.RESEND_API_KEY, focus,
            calendarPath: process.env.CALENDAR_KEY ? '/api/calendar.ics?key=' + encodeURIComponent(process.env.CALENDAR_KEY) : '' } };
}

const NEXT_BUTTON = { received: 'Mark received', strung: 'Mark strung', returned: 'Mark returned' };

function OrderCard({ order, couriers, onAction, busy }) {
    const [courier, setCourier] = useState(couriers[0]);
    const [trackingNumber, setTrackingNumber] = useState('');
    const [moveTo, setMoveTo] = useState(order.scheduledDate);
    const done = order.status === 'returned' || order.status === 'cancelled';
    const needsTracking = order.next === 'returned' && order.method === 'post';
    return (
        <li className="bg-white shadow p-5 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
                <span className="text-xl font-bold text-midnight-blue">{order.ref}</span>
                <StatusPill status={order.status} />
                {order.status !== 'cancelled' && <PaidPill paid={order.paid} />}
                {order.paid && order.paidVia && <span className="text-sm text-gray-600">{order.paidVia === 'card' ? 'by card' : 'marked by hand'}</span>}
                <span className="text-sm text-gray-500 ml-auto">Booked {formatDate(order.createdAt)}</span>
            </div>
            <p>
                <b>{order.name}</b> · {order.email}{order.phone ? ' · ' + order.phone : ''}
            </p>
            <p className="text-gray-700">
                {order.racquets} × {order.stringLabel} at {order.tension} lbs, {order.pattern} pattern
                {order.racquetModel ? ' · ' + order.racquetModel : ''} · <b>{formatPence(order.totalPence)}</b>{order.promoCode ? ' (code ' + order.promoCode + ')' : ''}
            </p>
            <p className="text-gray-700">
                {order.method === 'post' ? 'Post back to: ' + order.address.join(', ') : 'Drop-off and collect'}
            </p>
            {order.notes && <p className="bg-off-white border-l-4 border-clay-red px-3 py-2">{order.notes}</p>}
            {order.heardFrom && <p className="text-sm text-gray-600">Heard about us: {order.heardFrom}</p>}
            {order.trackingNumber && <p className="text-sm text-gray-600">Sent with {order.courier}, tracking {order.trackingNumber}</p>}

            {!done && (
                <div className="flex flex-wrap items-end gap-3 pt-2 border-t border-gray-200">
                    {!order.paid && (
                        <button type="button" disabled={busy} onClick={() => onAction(order, { action: 'paid' })} className="px-4 py-2 bg-grass-green text-white font-bold rounded-md disabled:opacity-50">Mark paid</button>
                    )}
                    {needsTracking && !order.blocked && (
                        <>
                            <div>
                                <label htmlFor={'courier-' + order.ref} className="block text-xs text-gray-600">Courier</label>
                                <select id={'courier-' + order.ref} value={courier} onChange={(e) => setCourier(e.target.value)} className={inputClass + ' !mt-0'}>
                                    {couriers.map((c) => <option key={c} value={c}>{c}</option>)}
                                </select>
                            </div>
                            <div>
                                <label htmlFor={'tracking-' + order.ref} className="block text-xs text-gray-600">Tracking number</label>
                                <input id={'tracking-' + order.ref} value={trackingNumber} onChange={(e) => setTrackingNumber(e.target.value)} className={inputClass + ' !mt-0'} />
                            </div>
                        </>
                    )}
                    {order.next && (
                        <button type="button" disabled={busy || order.blocked} title={order.blocked ? 'Mark this order paid first' : undefined}
                            onClick={() => onAction(order, { action: 'advance', courier, trackingNumber })}
                            className="px-4 py-2 bg-midnight-blue text-white font-bold rounded-md disabled:opacity-40">
                            {NEXT_BUTTON[order.next]}
                        </button>
                    )}
                    {order.blocked && <span className="text-sm text-clay-red font-bold">Waiting for payment</span>}
                    {order.status !== 'strung' && (
                        <div className="flex items-end gap-2">
                            <div>
                                <label htmlFor={'move-' + order.ref} className="block text-xs text-gray-600">Stringing day</label>
                                <input id={'move-' + order.ref} type="date" value={moveTo} onChange={(e) => setMoveTo(e.target.value)} className={inputClass + ' !mt-0'} />
                            </div>
                            <button type="button" disabled={busy || !moveTo || moveTo === order.scheduledDate} onClick={() => onAction(order, { action: 'reschedule', date: moveTo })} className="px-3 py-2 border-2 border-midnight-blue text-midnight-blue font-bold rounded-md disabled:opacity-40">Move</button>
                        </div>
                    )}
                    <Link href={'/order/' + order.ref + '?t=' + order.token} className="text-sm underline text-gray-600 ml-auto" target="_blank">Customer view</Link>
                    <button type="button" disabled={busy} onClick={() => onAction(order, { action: 'cancel' })} className="text-sm underline text-gray-600">Cancel order</button>
                </div>
            )}
        </li>
    );
}

function ScannedOrder({ order, focus, couriers, onAction, busy }) {
    return (
        <section className="mb-8" aria-label="Scanned order">
            <div className="flex flex-wrap items-baseline gap-3 mb-3">
                <h2 className="text-xl font-hiraKakuW8 font-bold text-midnight-blue">Scanned slip</h2>
                <Link href="/admin" className="text-sm underline ml-auto">Show all orders</Link>
            </div>
            {order
                ? <ul><OrderCard key={order.ref + order.status + order.paid + order.scheduledDate} order={order} couriers={couriers} onAction={onAction} busy={busy} /></ul>
                : <p className="bg-white shadow p-8 text-gray-600">No order {focus}. It may have been deleted, or the slip belongs to another site.</p>}
        </section>
    );
}

function CalendarLink({ path }) {
    const [copied, setCopied] = useState(false);
    const [url, setUrl] = useState(path);
    useEffect(() => { setUrl(window.location.origin + path); }, [path]);
    const copy = async () => {
        try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
        } catch (err) {
            setCopied(false);
        }
    };
    return (
        <details className="bg-white shadow p-5 mb-6">
            <summary className="font-bold text-midnight-blue cursor-pointer">See this schedule in Google Calendar</summary>
            <p className="text-sm text-gray-600 mt-3">In Google Calendar choose Other calendars, then From URL, and paste this address. It is read-only and Google refreshes it every few hours. Keep the address private: anyone who has it can see the schedule.</p>
            <div className="flex gap-2 mt-3">
                <input readOnly value={url} aria-label="Calendar address" className={inputClass + ' !mt-0 text-sm'} onFocus={(e) => e.target.select()} />
                <button type="button" onClick={copy} className="px-4 py-2 border-2 border-midnight-blue text-midnight-blue font-bold rounded-md whitespace-nowrap">{copied ? 'Copied' : 'Copy'}</button>
            </div>
        </details>
    );
}

export default function Admin({ orders, couriers, timing, week, today, showOutbox, calendarPath, focus }) {
    const router = useRouter();
    const [view, setView] = useState('open');
    const [busy, setBusy] = useState(false);
    const [failure, setFailure] = useState('');
    const [confirming, setConfirming] = useState(null);

    const open = orders.filter((o) => o.status !== 'returned' && o.status !== 'cancelled');
    const finished = orders.filter((o) => o.status === 'returned' || o.status === 'cancelled');
    const shown = view === 'open' ? open : finished;

    // Open orders grouped by the day they are booked in for, earliest first.
    const groups = [];
    if (view === 'open') {
        const dates = [...new Set(open.filter((o) => o.scheduledDate).map((o) => o.scheduledDate))].sort();
        for (const date of dates) groups.push({ date, orders: open.filter((o) => o.scheduledDate === date) });
        const waiting = open.filter((o) => !o.scheduledDate);
        if (waiting.length) groups.push({ date: '', orders: waiting });
    }
    const capacity = week.length ? week[0].capacity : 0;

    const send = async (order, body) => {
        setBusy(true);
        setFailure('');
        try {
            const res = await fetch('/api/admin/orders/' + order.ref, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
            });
            if (res.status === 401) {
                router.push('/admin/login');
                return;
            }
            const data = await res.json();
            if (!res.ok) setFailure(order.ref + ': ' + (data.error || 'Could not update the order.'));
            await router.replace(router.asPath, undefined, { scroll: false });
        } catch (err) {
            setFailure('Could not reach the server.');
        }
        setBusy(false);
    };

    const onAction = (order, body) => {
        if (body.action === 'cancel') {
            setConfirming(order);
            return;
        }
        send(order, body);
    };

    const signOut = async () => {
        await fetch('/api/admin/login', { method: 'DELETE' });
        router.push('/admin/login');
    };

    return (
        <main className="font-karla min-h-screen bg-gray-100 px-4 py-8">
            <Head><title>Order board | StringBox</title><meta name="robots" content="noindex" /></Head>
            <div className="max-w-3xl mx-auto">
                <div className="flex flex-wrap items-center gap-4 mb-2">
                    <h1 className="text-3xl font-hiraKakuW8 font-bold text-midnight-blue">Order board</h1>
                    <div className="ml-auto flex gap-4 text-sm">
                        {showOutbox && <Link href="/dev/outbox" className="underline">Email outbox</Link>}
                        {/* A file download from an API route, so a plain link rather than next/link. */}
                        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
                        <a href="/api/admin/mailing-list.csv" className="underline">Mailing list (CSV)</a>
                        <button type="button" onClick={signOut} className="underline">Sign out</button>
                    </div>
                </div>
                <p className="text-sm text-gray-600 mb-6">
                    {timing === 'upfront'
                        ? 'Customers pay after booking. An order cannot be marked strung until it is marked paid.'
                        : 'Customers pay when the racquet is strung. An order cannot be marked returned until it is marked paid.'}
                    {' '}Every button emails the customer.
                </p>

                {focus && <ScannedOrder order={orders.find((o) => o.ref === focus)} focus={focus} couriers={couriers} onAction={onAction} busy={busy} />}

                {!focus && <>
                <div className="flex gap-2 mb-4">
                    {[['open', 'Open (' + open.length + ')'], ['finished', 'Finished (' + finished.length + ')']].map(([key, label]) => (
                        <button key={key} type="button" onClick={() => setView(key)} aria-pressed={view === key}
                            className={'px-4 py-2 rounded-md font-bold ' + (view === key ? 'bg-midnight-blue text-white' : 'bg-white text-midnight-blue')}>{label}</button>
                    ))}
                </div>

                {failure && <p className="text-clay-red font-bold mb-4" role="alert">{failure}</p>}
                {confirming && (
                    <div className="bg-white border-l-8 border-clay-red shadow p-5 mb-4" role="alertdialog" aria-label="Confirm cancel">
                        <p>Cancel order <b>{confirming.ref}</b> for {confirming.name}? The customer will be emailed.</p>
                        <div className="flex gap-3 mt-3">
                            <button type="button" className="px-4 py-2 bg-clay-red text-white font-bold rounded-md" onClick={() => { const o = confirming; setConfirming(null); send(o, { action: 'cancel' }); }}>Yes, cancel it</button>
                            <button type="button" className="px-4 py-2 bg-gray-200 font-bold rounded-md" onClick={() => setConfirming(null)}>Keep it</button>
                        </div>
                    </div>
                )}

                {view === 'open' && (
                    <section className="bg-white shadow p-5 mb-6" aria-label="Workload">
                        <h2 className="font-bold text-midnight-blue">Workload: racquets booked per day</h2>
                        <ul className="grid grid-cols-5 gap-2 mt-3 max-sm:grid-cols-2">
                            {week.map((d) => {
                                const over = d.used > d.capacity;
                                const full = d.used >= d.capacity;
                                return (
                                    <li key={d.date} className={'border-t-4 px-3 py-2 bg-off-white ' + (over ? 'border-clay-red' : full ? 'border-midnight-blue' : d.used ? 'border-grass-green' : 'border-gray-300')}>
                                        <span className="block text-sm">{formatDay(d.date)}{d.date === today ? ' (today)' : ''}</span>
                                        <span className="block font-bold">{d.used} of {d.capacity}</span>
                                        <span className="block text-xs text-gray-600">{over ? 'Over capacity' : full ? 'Full' : (d.capacity - d.used) + ' free'}</span>
                                    </li>
                                );
                            })}
                        </ul>
                    </section>
                )}

                {view === 'open' && calendarPath && <CalendarLink path={calendarPath} />}

                {shown.length === 0 && <p className="bg-white shadow p-8 text-gray-600">{view === 'open' ? 'No open orders. New bookings appear here.' : 'Nothing finished yet.'}</p>}
                {view === 'open' && groups.map((group) => {
                    const count = group.orders.reduce((n, o) => n + o.racquets, 0);
                    return (
                        <section key={group.date || 'waiting'} className="mb-8">
                            <h2 className="flex flex-wrap items-baseline gap-3 mb-3">
                                <span className="text-xl font-hiraKakuW8 font-bold text-midnight-blue">
                                    {group.date ? formatDay(group.date) + (group.date === today ? ' (today)' : group.date < today ? ' (overdue)' : '') : 'Waiting for the racquet to arrive'}
                                </span>
                                <span className={'text-sm font-bold ' + (group.date && count > capacity ? 'text-clay-red' : 'text-gray-600')}>
                                    {group.date ? count + ' of ' + capacity + ' racquets' : count + (count === 1 ? ' racquet' : ' racquets') + ', scheduled on arrival'}
                                </span>
                            </h2>
                            <ul className="space-y-4">{group.orders.map((o) => <OrderCard key={o.ref + o.status + o.paid + o.scheduledDate} order={o} couriers={couriers} onAction={onAction} busy={busy} />)}</ul>
                        </section>
                    );
                })}
                {view !== 'open' && shown.length > 0 && <ul className="space-y-4">{shown.map((o) => <OrderCard key={o.ref + o.status + o.paid} order={o} couriers={couriers} onAction={onAction} busy={busy} />)}</ul>}
                </>}
            </div>
        </main>
    );
}
