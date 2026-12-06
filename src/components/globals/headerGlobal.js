import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/router';
import React from 'react';
import { NAV_LINKS } from './nav';
import MobileMenu from './mobileMenu';

export default function Header_global() {
    const router = useRouter();

    const linkClass = (href) => 'header-link duration-200 px-2 py-2 rounded-sm' + (router.pathname === href || (href !== '/' && router.pathname.startsWith(href + '/')) ? ' active-link' : '');

    return (
        <header id="home" className="text-black bg-off-white flex items-center justify-between px-40 py-2 fixed top-0 left-0 right-0 h-20 max-lg:px-5 z-50 shadow-sm">
            <Link href="/" passHref>
                <Image src="/images/logo/stringbox-logo-small.svg" alt="StringBox" width={94} height={60} style={{ height: 60, width: 'auto' }} priority />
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
