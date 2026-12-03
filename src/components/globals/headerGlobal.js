import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/router';
import React, { useState } from 'react';
import { NAV_LINKS } from './nav';

export default function Header_global() {
    const router = useRouter();
    const [menuOpen, setMenuOpen] = useState(false);

    const linkClass = (href) => 'header-link duration-200 px-2 py-2 rounded-sm' + (router.pathname === href ? ' active-link' : '');

    return (
        <header id="home" className="text-black bg-off-white flex items-center justify-between px-40 py-2 fixed top-0 left-0 right-0 h-20 max-lg:px-5 z-50 shadow-sm">
            <Link href="/" passHref>
                <Image src="/images/logo/black-logo.svg" alt="StringBox" width={97} height={60} style={{ height: 60, width: 'auto' }} priority />
            </Link>

            <button type="button" aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen} className="z-20 text-2xl absolute top-5 right-4 cursor-pointer block lg:hidden text-black" style={menuOpen ? { color: 'black' } : undefined} onClick={() => setMenuOpen(!menuOpen)}>
                {menuOpen ? '✖' : '☰'}
            </button>

            <ul className="list-none lg:flex hidden items-center">
                {NAV_LINKS.map((link) => (
                    <li key={link.href}><Link href={link.href} className={linkClass(link.href)}>{link.label}</Link></li>
                ))}
            </ul>

            <div className={'p-10 fixed top-0 right-0 h-full bg-white z-10 transition-transform duration-300 lg:hidden ' + (menuOpen ? 'translate-x-0' : 'translate-x-full')}>
                <ul className="list-none mt-20 mr-2 text-left text-lg text-black">
                    {NAV_LINKS.map((link) => (
                        <li key={link.href} className="mb-3"><Link href={link.href} onClick={() => setMenuOpen(false)} className="hover:text-clay-red">{link.label}</Link></li>
                    ))}
                </ul>
            </div>
        </header>
    );
}
