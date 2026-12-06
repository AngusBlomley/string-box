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
import { bankEnabled, paymentTiming, business } from "@/lib/business";
import Seo from "@/components/globals/seo";
import { SITE_URL } from "@/lib/site";
import { cardEnabled } from "@/lib/stripe";

export async function getStaticProps() {
  return { props: { timing: paymentTiming(), card: cardEnabled(), bank: bankEnabled(), jsonLd: businessJsonLd() } };
}

// schema.org details for Google: what the business is, where to drop off and when it is open.
function businessJsonLd() {
  const parts = business().postalAddress;
  const prices = STRINGS.map((s) => s.pricePence);
  const address = parts.length >= 4 ? {
    "@type": "PostalAddress",
    streetAddress: parts[1],
    addressLocality: parts[2],
    ...(parts.length >= 5 ? { addressRegion: parts[3] } : {}),
    postalCode: parts[parts.length - 1],
    addressCountry: "GB",
  } : undefined;
  return {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "@id": SITE_URL + "/#business",
    name: "StringBox",
    description: "Hand-strung tennis racquet restringing. Post your racquet from anywhere in the UK or drop it off in Donaghadee, County Down.",
    url: SITE_URL,
    logo: SITE_URL + "/icon-512.png",
    image: SITE_URL + "/images/og.png",
    priceRange: formatPence(Math.min(...prices)).replace(".00", "") + " to " + formatPence(Math.max(...prices)).replace(".00", ""),
    currenciesAccepted: "GBP",
    paymentAccepted: "Credit card, debit card, cash",
    ...(address ? { address } : {}),
    areaServed: { "@type": "Country", name: "United Kingdom" },
    openingHoursSpecification: [{
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
      opens: "10:00",
      closes: "21:00",
    }],
    makesOffer: STRINGS.filter((s) => s.id !== "own").map((s) => ({
      "@type": "Offer",
      name: "Racquet restring, " + s.name.toLowerCase(),
      price: (s.pricePence / 100).toFixed(2),
      priceCurrency: "GBP",
    })),
  };
}

const FROM_PRICE = formatPence(Math.min(...STRINGS.filter((s) => s.id !== "own").map((s) => s.pricePence))).replace(".00", "");

export default function Index({ timing, card, bank, jsonLd }) {

  return (
    <main className="font-karla">
      <Seo
        title="Tennis Racquet Restringing by Post or Drop-off | StringBox, County Down"
        description="Tennis racquets hand strung by a stringer with 40 years of experience, from £25 with string included. Post from anywhere in the UK or drop off in Donaghadee."
        path="/"
        jsonLd={jsonLd}
      />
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
          <h1 className="text-white/90 font-bold uppercase tracking-widest text-sm mb-4 w-full mx-auto">Tennis racquet restringing · County Down and by post across the UK</h1>
          <div className="leading-snug font-hiraKakuW8 font-bold text-white text-4xl w-full mx-auto max-lg:text-4xl">
            <p>You Box It.</p>
            <p>We String It.</p>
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
