/* eslint-disable react/no-unescaped-entities */
import Image from 'next/image';

// Left to right along the chart, each one a step higher than the last.
const TYPES = [
    {
        name: 'Natural Gut',
        step: 'lg:mt-36',
        points: [
            'The deepest ball pocket: the ball keeps more of its shape, so more of its incoming energy is retained.',
            'The most efficient energy return of any string.',
            'Adds power and comfort, with the most shock and vibration reduction.',
        ],
    },
    {
        name: 'Multifilament',
        step: 'lg:mt-24',
        points: [
            'Designed to perform like natural gut at a more affordable price.',
            'Not affected by moisture.',
        ],
    },
    {
        name: 'Synthetic Gut',
        step: 'lg:mt-12',
        points: [
            'Also called solid core: a single core with outer wraps, returning less energy to the ball.',
            'A crisp feel for players who want solid performance and value. Many variations are available.',
        ],
    },
    {
        name: 'Polyester',
        step: 'lg:mt-0',
        points: [
            "A longer dwell time (the time the ball is on the strings) flattens the ball more, for more control. Less energy is returned, which suits the stiffer, more powerful racquets of today's game.",
            'A firmer feel. Best for fast swing speeds.',
        ],
    },
];

function StringTypes() {
    return (
        <section id="string-types" className="scroll-mt-24 w-9/12 mx-auto mt-40 max-xl:w-full max-xl:px-6 max-lg:mt-24">
            <div className="ml-20 mb-14 relative max-lg:ml-0 max-lg:mb-10">
                <div className="h-36 w-14 bg-clay-red absolute -z-10 top-0"></div>
                <h2 className="leading-snug ml-8 pt-2 text-5xl font-hiraKakuW8 font-bold text-midnight-blue relative">
                    STRING <br></br>TYPES
                </h2>
            </div>
            <div className="relative isolate overflow-hidden lg:border-b-8 lg:border-l-8 border-black lg:pl-16 lg:pr-10 lg:pt-12 lg:pb-20">
                <Image alt="" src="/images/svg/grid.svg" height={1500} width={1500} className="absolute inset-0 w-full h-full object-cover -z-10 max-lg:hidden" />
                <Image alt="" src="/images/svg/ball1.svg" height={120} width={120} className="absolute left-20 top-6 max-lg:hidden" />
                <span className="absolute left-3 top-6 text-lg font-hiraKakuW8 text-midnight-blue [writing-mode:vertical-rl] rotate-180 max-lg:hidden">Tension</span>
                <span className="absolute right-6 bottom-3 text-lg font-hiraKakuW8 text-midnight-blue max-lg:hidden">Tension</span>
                <div className="grid grid-cols-4 gap-10 items-start max-lg:grid-cols-1">
                    {TYPES.map((type) => (
                        <div key={type.name} className={type.step}>
                            <h3 className="flex items-center gap-3 font-hiraKakuW8 font-extrabold text-lg text-midnight-blue">
                                <span className="h-6 w-6 bg-clay-red rounded-full shrink-0"></span>
                                {type.name}
                            </h3>
                            <ul className="list-disc list-outside ml-9 mt-2 leading-relaxed">
                                {type.points.map((point) => <li key={point} className="mt-3">{point}</li>)}
                            </ul>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}

export default StringTypes;
