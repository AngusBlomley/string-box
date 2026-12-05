/* eslint-disable react/no-unescaped-entities */
import React from 'react';
import Link from 'next/link';
import ContactForm from "../components/index/contact";
import Footer from "../components/globals/footer";
import Header from "../components/index/headerIndex";
import Service from "../components/index/service";
import StringTypes from "../components/index/stringTypes";
import About from "../components/index/about";
import Pricing from "../components/index/pricing";
import BookCta from "../components/index/bookCta";
import { STRINGS, formatPence } from "@/lib/pricing";
import { bankEnabled, paymentTiming } from "@/lib/business";
import { cardEnabled } from "@/lib/stripe";

export async function getStaticProps() {
  return { props: { timing: paymentTiming(), card: cardEnabled(), bank: bankEnabled() } };
}

const FROM_PRICE = formatPence(Math.min(...STRINGS.filter((s) => s.id !== "own").map((s) => s.pricePence))).replace(".00", "");

export default function Index({ timing, card, bank }) {

  return (
    <main className="font-karla">
      <div className="px-40 max-lg:px-5">
        <video
          src="videos/video.mp4"
          className="w-full h-full object-cover absolute top-0 left-0 -z-10 filter brightness-75"
          autoPlay
          loop
          muted
          playsInline
        />
        <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-r from-black via-black/30 to-transparent -z-10"></div>

        <Header />

        <section className="h-screen flex flex-col align-center justify-center">
          <div className="leading-snug font-hiraKakuW8 font-bold text-white text-4xl w-full mx-auto max-lg:text-4xl">
            <h1>You Box It.</h1>
            <h2>We String It.</h2>
          </div>

          <div className=" font-karla text-white mt-10 w-full mx-auto">
            <p>Restringing your racquet improves its performance and prolongs its life.
              <br></br>Strung by hand, with 40 years of professional experience.</p>
            <p className="mt-4 font-bold text-lg">From {FROM_PRICE} per racquet, string included. Post it or drop it off.</p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link href="/stringing" className="bg-clay-red text-white font-bold px-6 py-3 rounded hover:opacity-90">Book a restring</Link>
              <Link href="/track" className="border border-white text-white font-bold px-6 py-3 rounded hover:bg-white hover:text-black">Track my order</Link>
            </div>
          </div>
        </section>
      </div>

      <Service timing={timing} card={card} bank={bank} />
      <Pricing card={card} bank={bank} />
      <About />
      <BookCta title="You box it. We string it." text="Book in two minutes. No account needed." />
      <StringTypes id="string-types" />
      <BookCta title="Know what you want?" text="Pick your string and tension, and we will take it from there." />
      <ContactForm id="contact" />
      <Footer />
    </main>
  );
}
