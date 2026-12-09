import Link from 'next/link';

function Footer() {
    return (
        <footer className="bg-gray-800 text-white text-center p-4">
            <p className="text-sm font-medium">© {new Date().getFullYear()} STRINGBOX. All rights reserved.</p>
            <p className="text-sm mt-1 opacity-70">
                <Link href="/stringing" className="hover:underline">Book a restring</Link>
                <span className="mx-2">·</span>
                <Link href="/track" className="hover:underline">Track my order</Link>
                <span className="mx-2">·</span>
                <Link href="/blog" className="hover:underline">Stringing advice</Link>
                <span className="mx-2">·</span>
                <Link href="/terms" className="hover:underline">Terms</Link>
                <span className="mx-2">·</span>
                <Link href="/privacy" className="hover:underline">Privacy</Link>
            </p>
            <p className="text-xs mt-2 opacity-60">
                Website by{" "}
                <a href="https://www.angusblomley.com/websites" className="underline hover:opacity-100">Angus Blomley</a>
            </p>
        </footer>
    );
}

export default Footer;
