/* eslint-disable react/no-unescaped-entities */
import useFadeLeft from "../animations";
import Image from 'next/image';

export default function About() {

    useFadeLeft();

    return (

        <section className="relative py-10 mt-40 max-lg:px-6 max-lg:mt-24 pb-0">
            <Image
                alt="strings-breaking"
                src="/images/stock/asset2.webp"
                height={600}
                width={600}
                className="absolute top-1/2 left-1/2 transform -translate-x-20 -translate-y-56 max-lg:hidden"
            />

            <div className="flex flex-row justify-center max-lg:justify-start">
                <Image
                    alt="strings-breaking"
                    src="/images/stock/asset1.webp"
                    height={600}
                    width={600}
                    className=" shadow-2xl max-lg:hidden"
                />
                <div className="ml-36 bg-clay-red w-14 h-96 shadow-2xl max-lg:ml-0 max-lg:h-64"></div>
                <h2 className="observe-fade-in leading-normal -ml-5 font-hiraKakuW8 font-bold text-midnight-blue text-5xl mb-10">HOW<br></br>WE<br></br>STRING</h2>
            </div>
            <Image alt="A ball striking racquet strings" src="/images/stock/asset1.webp" height={600} width={600} className="lg:hidden w-full h-56 object-cover" />
            <div className="flex flex-row flex-grow justify-center">
                <Image
                    alt="strings-breaking"
                    src="/images/stock/asset3.webp"
                    height={700}
                    width={500}
                    className="mt-10 shadow-2xl max-lg:hidden"
                />
                <p className="w-[440px] mt-64 mb-4 ml-10 max-lg:mt-10 max-lg:ml-0 max-lg:w-full leading-relaxed"><span className="max-lg:hidden"><br></br><br></br></span>StringBox is a professional racquet stringing service. Every racquet is strung by hand, using high-quality strings from the top brands. Every player has their own preferences, so we keep a wide selection of professional strings. Tell us the brand or type you like when you book.
                    <br></br><br></br>
                    You can also send us your own string with your racquet, or ask for one we don't normally stock. Either way, you get exactly the setup you want.</p>
            </div>
        </section>
    )
};