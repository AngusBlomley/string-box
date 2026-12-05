import Head from 'next/head';
import Link from 'next/link';
import { formatDate } from '@/components/order/ui';
import { listOutbox } from '@/lib/email';
import { isAdmin } from '@/lib/adminAuth';

// Shows every email the site has produced. While RESEND_API_KEY is unset no
// email leaves the machine, so this page is how a tester reads them.
export async function getServerSideProps({ req, res }) {
    if (process.env.NODE_ENV === 'production' && !isAdmin(req)) return { notFound: true };
    res.setHeader('Cache-Control', 'private, no-store');
    return { props: { messages: await listOutbox(), live: Boolean(process.env.RESEND_API_KEY) } };
}

export default function Outbox({ messages, live }) {
    return (
        <main className="font-karla min-h-screen bg-gray-100 px-4 py-8">
            <Head><title>Email outbox | StringBox</title><meta name="robots" content="noindex" /></Head>
            <div className="max-w-3xl mx-auto">
                <div className="flex items-center gap-4">
                    <h1 className="text-3xl font-hiraKakuW8 font-bold text-midnight-blue">Email outbox</h1>
                    <Link href="/admin" className="ml-auto underline text-sm">Order board</Link>
                </div>
                <p className="text-sm text-gray-600 mt-2 mb-6">
                    {live ? 'Emails are being sent for real. This is the record of them.' : 'Test mode: nothing is sent. These are the emails customers and the owner would receive, newest first.'}
                </p>
                {messages.length === 0 && <p className="bg-white shadow p-8 text-gray-600">No emails yet. Book a restring to see the first one.</p>}
                <ul className="space-y-4">
                    {messages.map((m) => (
                        <li key={m.id} className="bg-white shadow p-5">
                            <p className="text-sm text-gray-500">{formatDate(m.at)} · to {m.to_addr} · {m.delivery}</p>
                            <p className="font-bold mt-1">{m.subject}</p>
                            {m.html
                                ? <iframe title={m.subject} srcDoc={m.html} sandbox="allow-same-origin" className="w-full mt-3 border-0" style={{ height: 480 }}
                                    onLoad={(e) => { const d = e.target.contentDocument; if (d) e.target.style.height = d.documentElement.scrollHeight + 'px'; }} />
                                : <pre className="whitespace-pre-wrap font-karla mt-3 text-gray-800">{m.body}</pre>}
                        </li>
                    ))}
                </ul>
            </div>
        </main>
    );
}
