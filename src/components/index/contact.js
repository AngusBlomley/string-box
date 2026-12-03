import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';

const fieldClass = 'mt-2 block w-full border border-gray-300 rounded-md px-4 py-3 focus:outline-none focus:ring-2 focus:ring-midnight-blue';

function ContactForm() {
    const [formData, setFormData] = useState({ name: '', email: '', message: '' });
    const [status, setStatus] = useState({ state: 'idle', message: '' });

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setStatus({ state: 'sending', message: '' });
        try {
            const res = await fetch('/api/contact', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Something went wrong, please try again.');
            setFormData({ name: '', email: '', message: '' });
            setStatus({ state: 'sent', message: 'Thanks, your message has been sent.' });
        } catch (err) {
            setStatus({ state: 'error', message: err.message });
        }
    };

    return (
        <section id="contact" className="scroll-mt-24 mx-auto w-8/12 max-lg:w-full max-lg:px-6 mt-40 mb-40 max-lg:mt-24 max-lg:mb-24">
            <div className="relative mb-14">
                <div className="h-28 w-14 bg-clay-red absolute -z-10 top-0 left-0"></div>
                <h2 className="pl-6 pt-10 text-5xl font-hiraKakuW8 font-bold text-midnight-blue">CONTACT</h2>
            </div>
            <div className="grid grid-cols-2 gap-16 items-start max-lg:grid-cols-1 max-lg:gap-10">
                <div>
                    <p className="text-lg leading-relaxed">Not sure which string or tension suits you, or have a question about an order? Send a message and we will get back to you.</p>
                    <p className="mt-4 leading-relaxed text-gray-700">
                        If it is about a booking, include your order reference. You can also <Link href="/track" className="underline font-bold text-midnight-blue">track your order</Link> at any time.
                    </p>
                    <Image alt="A tennis racquet balanced on a ball" src="/images/stock/balance.webp" width={800} height={600} className="w-full h-72 object-cover shadow-2xl mt-10 max-lg:hidden" />
                </div>
                <form onSubmit={handleSubmit} className="bg-off-white border-t-4 border-midnight-blue p-8 max-sm:p-6 space-y-6">
                    <div>
                        <label htmlFor="contact-name" className="font-bold text-midnight-blue">Name</label>
                        <input id="contact-name" type="text" name="name" autoComplete="name" required className={fieldClass} value={formData.name} onChange={handleChange} />
                    </div>
                    <div>
                        <label htmlFor="contact-email" className="font-bold text-midnight-blue">Email</label>
                        <input id="contact-email" type="email" name="email" autoComplete="email" required className={fieldClass} value={formData.email} onChange={handleChange} />
                    </div>
                    <div>
                        <label htmlFor="contact-message" className="font-bold text-midnight-blue">Message</label>
                        <textarea id="contact-message" name="message" rows="6" required className={fieldClass} value={formData.message} onChange={handleChange}></textarea>
                    </div>
                    <button type="submit" disabled={status.state === 'sending'} className="bg-clay-red text-white font-bold px-6 py-3 rounded hover:opacity-90 disabled:opacity-50">
                        {status.state === 'sending' ? 'Sending…' : 'Send message'}
                    </button>
                    {status.message && (
                        <p role="status" className={'font-bold ' + (status.state === 'error' ? 'text-clay-red' : 'text-grass-green')}>{status.message}</p>
                    )}
                </form>
            </div>
        </section>
    );
}

export default ContactForm;
