import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/router';
import React, { useState, useEffect } from 'react';
import { NAV_LINKS } from '../globals/nav';
import MobileMenu from '../globals/mobileMenu';
import { handleHeaderScroll, updateHeaderOnScroll } from '../animations';

export default function Header() {
    const router = useRouter();
    const [headerStyle, setHeaderStyle] = useState({ backgroundColor: 'transparent', color: 'white' });

    useEffect(() => {
        const scrollHandler = handleHeaderScroll(setHeaderStyle, () => {});
        window.addEventListener('scroll', scrollHandler);
        updateHeaderOnScroll(setHeaderStyle, () => {});
        return () => window.removeEventListener('scroll', scrollHandler);
    }, []);

    const linkClass = (href) => 'header-link duration-200 px-2 py-2 rounded-sm' + (router.pathname === href ? ' active-link' : '');

    return (
        <header id="home" className="text-white flex items-center justify-between px-40 py-2 fixed top-0 left-0 right-0 h-20 max-lg:px-5 z-50" style={{ ...headerStyle, transition: 'background-color 0.2s, color 0.2s' }}>
            <Link href="/" passHref>
                <Image src="/images/logo/stringbox-logo-small-white.svg" alt="StringBox" width={94} height={60} style={{ height: 60, width: 'auto' }} priority />
            </Link>

            <ul className="list-none lg:flex hidden items-center">
                {NAV_LINKS.map((link) => (
                    <li key={link.href}><Link href={link.href} className={linkClass(link.href)}>{link.label}</Link></li>
                ))}
            </ul>

            <MobileMenu />
        </header>
    );
}
