import Link from 'next/link';
import { STRINGS, RETURN_POSTAGE_PENCE, TURNAROUND, formatPence, multiRacquetOffer } from '@/lib/pricing';

export default function Pricing({ card, bank }) {
    const facts = [
        { title: 'Post or drop off', text: 'Send your racquet from anywhere in the UK, or bring it in. Tracked return postage is ' + formatPence(RETURN_POSTAGE_PENCE) + ' per order.' },
        card
            ? { title: 'Pay online', text: 'Pay securely by card' + (bank ? ', or by bank transfer if you prefer' : '') + '. Drop-off customers can also pay in cash. Your order page shows the moment we have it.' }
            : bank
                ? { title: 'Pay by bank transfer', text: 'Book first, then pay from your banking app using the details we send you. Your order page shows the moment we have it.' }
                : { title: 'Pay in person', text: 'Pay when you hand over or collect your racquet.' },
        TURNAROUND
            ? { title: 'Quick turnaround', text: TURNAROUND + ' We email you when it arrives, when it is strung and when it is on its way back.' }
            : { title: 'Tracked at every step', text: 'We email you when your racquet arrives, when it is strung and when it is on its way back.' },
    ];
    const offer = multiRacquetOffer();
    return (
        <section id="prices" className="scroll-mt-24 mx-auto w-8/12 max-lg:w-full max-lg:px-6 mt-40 max-lg:mt-24">
            <div className="relative mb-14">
                <div className="h-28 w-14 bg-clay-red absolute -z-10 top-0 left-0"></div>
                <h2 className="pl-6 pt-10 text-5xl font-hiraKakuW8 font-bold text-midnight-blue">PRICES</h2>
            </div>
            <p className="max-w-2xl mb-12 text-lg leading-relaxed">One price per racquet, with the string and the labour included. Choose your string when you book.{offer ? ' Book ' + offer.minRacquets + ' or more racquets together and take ' + offer.percent + '% off.' : ''}</p>
            <ul className="grid grid-cols-5 gap-6 max-xl:grid-cols-3 max-sm:grid-cols-2 max-sm:gap-4">
                {STRINGS.map((s) => (
                    <li key={s.id} className="border-t-4 border-midnight-blue bg-off-white p-6 max-sm:p-5 flex flex-col">
                        <span className="font-hiraKakuW8 font-bold text-midnight-blue">{s.name}</span>
                        <span className="text-3xl font-bold mt-4">{formatPence(s.pricePence).replace('.00', '')}</span>
                        <span className="text-sm text-gray-600 mt-3 leading-relaxed">{s.blurb}</span>
                    </li>
                ))}
            </ul>
            <div className="grid grid-cols-3 gap-12 mt-16 max-lg:grid-cols-1 max-lg:gap-10">
                {facts.map((f) => (
                    <div key={f.title}>
                        <h3 className="font-hiraKakuW8 font-bold text-lg border-b-2 border-black pb-3">{f.title}</h3>
                        <p className="pt-4 leading-relaxed">{f.text}</p>
                    </div>
                ))}
            </div>
            <div className="mt-14 flex flex-wrap gap-4">
                <Link href="/stringing" className="bg-clay-red text-white font-bold px-6 py-3 rounded hover:opacity-90">Book a restring</Link>
                <Link href="/#string-types" className="border-2 border-midnight-blue text-midnight-blue font-bold px-6 py-3 rounded hover:bg-midnight-blue hover:text-white">Which string suits me?</Link>
            </div>
        </section>
    );
}
