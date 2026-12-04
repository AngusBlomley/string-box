import Link from 'next/link';
import React, { useEffect, useState } from 'react';
import { NAV_LINKS } from './nav';

const Icon = ({ open }) => (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
        {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
    </svg>
);

// Slide-in menu for small screens. Closes on a tap outside, on Escape, or when a link is chosen.
export default function MobileMenu() {
    const [open, setOpen] = useState(false);

    useEffect(() => {
        if (!open) return undefined;
        const onKey = (e) => e.key === 'Escape' && setOpen(false);
        document.addEventListener('keydown', onKey);
        const overflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.removeEventListener('keydown', onKey);
            document.body.style.overflow = overflow;
        };
    }, [open]);

    return (
        <div className="lg:hidden">
            <button type="button" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} className={'relative z-30 p-2 -mr-2 cursor-pointer' + (open ? ' text-black' : '')} onClick={() => setOpen(!open)}>
                <Icon open={open} />
            </button>

            <div aria-hidden="true" onClick={() => setOpen(false)} className={'fixed inset-0 z-10 bg-black/40 transition-opacity duration-300 ' + (open ? 'opacity-100' : 'opacity-0 pointer-events-none')} />

            <nav className={'fixed top-0 right-0 h-full w-64 max-w-[80vw] bg-white z-20 shadow-xl transition-transform duration-300 ' + (open ? 'translate-x-0' : 'translate-x-full')}>
                <ul className="list-none mt-24 px-8 text-left text-lg text-black">
                    {NAV_LINKS.map((link) => (
                        <li key={link.href}><Link href={link.href} onClick={() => setOpen(false)} className="block py-3 border-b border-gray-100 hover:text-clay-red">{link.label}</Link></li>
                    ))}
                </ul>
            </nav>
        </div>
    );
}
