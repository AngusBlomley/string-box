import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';

// Each icon has named parts so its own animation can play when its step is active (see globals.css).
const ICONS = {
    book: <><rect x="3" y="4" width="18" height="16" rx="2" /><line x1="3" y1="9" x2="21" y2="9" /><line className="flow-draw" style={{ '--len': 7, '--d': '0.1s' }} x1="7" y1="13" x2="14" y2="13" /><line className="flow-draw" style={{ '--len': 5, '--d': '0.35s' }} x1="7" y1="16" x2="12" y2="16" /><polyline className="flow-draw" style={{ '--len': 6, '--d': '0.6s' }} points="15.5,15.5 17,17 19.5,13.5" /></>,
    pay: <><polygon className="flow-pop" points="3,9 12,3 21,9" /><line className="flow-rise" style={{ '--d': '0.1s' }} x1="6" y1="11" x2="6" y2="18" /><line className="flow-rise" style={{ '--d': '0.25s' }} x1="12" y1="11" x2="12" y2="18" /><line className="flow-rise" style={{ '--d': '0.4s' }} x1="18" y1="11" x2="18" y2="18" /><line x1="3" y1="21" x2="21" y2="21" /></>,
    send: <g className="flow-drop"><path d="M3 8l9-5 9 5v8l-9 5-9-5z" /><path className="flow-draw" style={{ '--len': 21, '--d': '0.45s' }} d="M3 8l9 5 9-5" /><line className="flow-draw" style={{ '--len': 8, '--d': '0.7s' }} x1="12" y1="13" x2="12" y2="21" /></g>,
    string: <g className="flow-swing"><ellipse cx="12" cy="8" rx="6" ry="6.5" /><line x1="12" y1="14.5" x2="12" y2="22" /><line className="flow-draw" style={{ '--len': 11, '--d': '0.1s' }} x1="9" y1="2.6" x2="9" y2="13.4" /><line className="flow-draw" style={{ '--len': 11, '--d': '0.3s' }} x1="15" y1="2.6" x2="15" y2="13.4" /><line className="flow-draw" style={{ '--len': 12, '--d': '0.5s' }} x1="6.3" y1="6" x2="17.7" y2="6" /><line className="flow-draw" style={{ '--len': 12, '--d': '0.7s' }} x1="6.3" y1="10" x2="17.7" y2="10" /></g>,
    back: <g className="flow-drive"><rect x="1" y="6" width="13" height="10" /><path d="M14 9h4l3 3v4h-7z" /><circle className="flow-wheel" cx="6" cy="18" r="2" /><circle className="flow-wheel" cx="17" cy="18" r="2" /></g>,
};

function steps(timing, card, bank) {
    const book = { icon: 'book', title: 'Book online', text: 'Choose your string and tension. It takes two minutes.' };
    const send = { icon: 'send', title: 'Post it or drop it off', text: 'Box your racquet with your order reference inside.' };
    const string = { icon: 'string', title: 'We string it by hand', text: 'Strung to your tension. We email you when it is ready.' };
    const back = { icon: 'back', title: 'Back to you', text: 'Posted with a tracking number, or ready to collect.' };
    if (timing === 'when-ready') {
        const pay = card
            ? { icon: 'pay', title: 'Pay online', text: 'By card on our secure checkout' + (bank ? ', or by bank transfer,' : '') + ' once it is strung.' }
            : { icon: 'pay', title: 'Pay by bank transfer', text: 'We send the account details once your racquet is strung.' };
        return [book, send, string, pay, back];
    }
    const pay = card
        ? { icon: 'pay', title: 'Pay online', text: 'By card on our secure checkout' + (bank ? ', or by bank transfer if you prefer.' : '. It takes a minute.') }
        : { icon: 'pay', title: 'Pay by bank transfer', text: 'We send the account details as soon as you book.' };
    return [book, pay, send, string, back];
}

export default function Service({ timing, card, bank }) {
    const list = steps(timing, card, bank);
    const flowRef = useRef(null);
    // 'static': no animation (no JavaScript yet, or reduced motion). 'waiting': hidden until scrolled to. 'playing': revealed.
    const [phase, setPhase] = useState('static');
    const [active, setActive] = useState(-1);

    useEffect(() => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
        setPhase('waiting');
        const observer = new IntersectionObserver((entries) => {
            if (entries.some((e) => e.isIntersecting)) {
                setPhase('playing');
                observer.disconnect();
            }
        }, { threshold: 0.3 });
        if (flowRef.current) observer.observe(flowRef.current);
        return () => observer.disconnect();
    }, []);

    // Once revealed, a highlight walks through the steps to show the order moving.
    useEffect(() => {
        if (phase !== 'playing') return;
        const count = list.length;
        const start = setTimeout(() => setActive(0), count * 180 + 400);
        const tick = setInterval(() => setActive((a) => (a < 0 ? a : (a + 1) % count)), 2400);
        return () => {
            clearTimeout(start);
            clearInterval(tick);
        };
    }, [phase, list.length]);

    const hidden = phase === 'waiting';
    return (
        <section id="service" className="scroll-mt-24 mx-auto w-8/12 max-lg:w-full max-lg:px-6 mt-32 max-lg:mt-20">
            <div className="relative mb-16 max-lg:mb-12">
                <div className="h-28 w-14 bg-clay-red absolute -z-10 top-0 left-0"></div>
                <h2 className="pl-6 pt-10 text-5xl font-hiraKakuW8 font-bold text-midnight-blue">HOW IT WORKS</h2>
            </div>

            <ol ref={flowRef} className="grid grid-cols-5 gap-8 max-lg:grid-cols-1 max-lg:gap-0">
                {list.map((step, i) => (
                    <li key={step.title} style={{ transitionDelay: phase === 'playing' && active < 0 ? i * 180 + 'ms' : '0ms' }}
                        className={'relative lg:text-center max-lg:flex max-lg:gap-5 max-lg:pb-10 transition-all duration-500 ease-out ' + (hidden ? 'opacity-0 translate-y-4' : 'opacity-100 translate-y-0')}>
                        {i < list.length - 1 && (
                            <>
                                {/* connector to the next step: across on desktop, down on phones */}
                                <span aria-hidden="true" style={{ transitionDelay: active < 0 ? i * 180 + 250 + 'ms' : '0ms' }} className={'max-lg:hidden absolute top-10 left-[calc(50%+3rem)] right-[calc(-50%+2.25rem)] h-0.5 origin-left transition-all duration-500 ' + (hidden ? 'scale-x-0 ' : 'scale-x-100 ') + (active === i ? 'bg-clay-red opacity-100' : 'bg-midnight-blue opacity-40')}></span>
                                <span aria-hidden="true" className={'max-lg:hidden absolute top-[2.125rem] right-[calc(-50%+1.75rem)] border-y-[6px] border-y-transparent border-l-[9px] transition-all duration-500 ' + (hidden ? 'opacity-0 ' : '') + (active === i ? 'border-l-clay-red' : 'border-l-midnight-blue' + (hidden ? '' : ' opacity-70'))} style={{ transitionDelay: active < 0 ? i * 180 + 500 + 'ms' : '0ms' }}></span>
                                <span aria-hidden="true" className={'lg:hidden absolute left-8 top-16 bottom-0 w-0.5 origin-top transition-all duration-500 ' + (hidden ? 'scale-y-0 ' : 'scale-y-100 ') + (active === i ? 'bg-clay-red opacity-100' : 'bg-midnight-blue opacity-30')}></span>
                            </>
                        )}
                        <div className={'relative shrink-0 h-20 w-20 max-lg:h-16 max-lg:w-16 lg:mx-auto rounded-full border-2 border-midnight-blue flex items-center justify-center transition-all duration-500 ' + (active === i ? 'flow-active bg-midnight-blue scale-110 shadow-lg' : 'bg-white scale-100')}>
                            <svg viewBox="0 0 24 24" className={'overflow-visible h-10 w-10 max-lg:h-8 max-lg:w-8 transition-colors duration-500 ' + (active === i ? 'text-white' : 'text-midnight-blue')} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICONS[step.icon]}</svg>
                            <span className="absolute -top-1 -right-1 h-7 w-7 rounded-full bg-clay-red text-white text-sm font-bold flex items-center justify-center">{i + 1}</span>
                        </div>
                        <div className="lg:mt-6">
                            <h3 className="font-hiraKakuW8 font-bold text-lg leading-snug">{step.title}</h3>
                            <p className="mt-3 text-gray-700 leading-relaxed">{step.text}</p>
                        </div>
                    </li>
                ))}
            </ol>

            <div className="mt-14 flex flex-wrap gap-4 max-lg:mt-4">
                <Link href="/stringing" className="bg-clay-red text-white font-bold px-6 py-3 rounded hover:opacity-90">Book a restring</Link>
                <Link href="/track" className="border-2 border-midnight-blue text-midnight-blue font-bold px-6 py-3 rounded hover:bg-midnight-blue hover:text-white">Track my order</Link>
            </div>

            <div className="grid grid-cols-3 gap-8 mt-20 max-lg:grid-cols-1 max-lg:mt-14">
                <Image alt="A racquet being strung by hand" width={800} height={600} src="/images/stock/stringing.webp" className="w-full h-64 object-cover shadow-2xl max-lg:h-56" />
                <Image alt="A fresh grip being wrapped" width={800} height={600} src="/images/stock/gripping.webp" className="w-full h-64 object-cover shadow-2xl max-lg:hidden" />
                <Image alt="Racquets with new grips" width={800} height={600} src="/images/stock/grips.webp" className="w-full h-64 object-cover shadow-2xl max-lg:hidden" />
            </div>
        </section>
    );
}
