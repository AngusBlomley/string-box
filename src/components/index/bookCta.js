import Link from 'next/link';

export default function BookCta({ title, text }) {
    return (
        <section className="bg-midnight-blue text-white mt-40 max-lg:mt-24">
            <div className="w-8/12 max-lg:w-full max-lg:px-6 mx-auto py-16 max-lg:py-12 flex flex-wrap items-center justify-between gap-6">
                <div>
                    <h2 className="font-hiraKakuW8 font-bold text-2xl">{title}</h2>
                    {text && <p className="mt-2 opacity-80">{text}</p>}
                </div>
                <Link href="/stringing" className="bg-clay-red text-white font-bold px-6 py-3 rounded hover:opacity-90">Book a restring</Link>
            </div>
        </section>
    );
}
