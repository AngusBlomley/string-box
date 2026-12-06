/* eslint-disable react/no-unescaped-entities */
import Link from 'next/link';
import LegalPage from '@/components/globals/legalPage';
import { bankEnabled, business, paymentTiming, payWords } from '@/lib/business';
import { cardEnabled } from '@/lib/stripe';
import { MAX_TENSION, MIN_TENSION, RETURN_POSTAGE_PENCE, formatPence } from '@/lib/pricing';

export async function getServerSideProps() {
    const b = business();
    return {
        props: {
            name: b.name, trader: b.traderName, email: b.contactEmail, address: b.postalAddress,
            timing: paymentTiming(), how: payWords(cardEnabled(), bankEnabled()), card: cardEnabled(),
        },
    };
}

export default function Terms({ name, trader, email, address, timing, how, card }) {
    const mail = <a href={'mailto:' + email}>{email}</a>;
    return (
        <LegalPage title="Terms of service" updated="5 December 2026" path="/terms" description="The terms for booking a racquet restring with StringBox: prices, payment, postage, turnaround, cancellations and your rights as a customer.">
            <p>These terms apply when you book a racquet restring with {name} through this website. Please read them before you book. You will be asked to agree to them when you book.</p>

            <h2>1. Who we are</h2>
            <p>{name} is a racquet stringing service{trader ? <> run by {trader}</> : null}. Our address is {address.join(', ')}. You can contact us by email at {mail} or through the <Link href="/#contact">contact form</Link>.</p>

            <h2>2. Your booking</h2>
            <ul>
                <li>When you book, we email you a confirmation with your order reference and a link to your order page. Your contract with us starts when we send that confirmation.</li>
                <li>We restring your racquet with the string, tension ({MIN_TENSION} to {MAX_TENSION} lbs) and pattern you choose, with reasonable care and skill. If something you ask for is not possible or not safe for your frame, we will contact you before we start.</li>
                <li>If we cannot accept your booking, for example because we do not have your chosen string, we will tell you and refund anything you have paid in full.</li>
            </ul>

            <h2>3. Prices and payment</h2>
            <ul>
                <li>Prices are shown in pounds sterling and include the string, unless you send your own, and the labour. The price you see when you book is the price you pay.</li>
                <li>{timing === 'upfront'
                    ? 'You pay ' + how + ' after booking. We start work once we have both your payment and your racquet.'
                    : 'You pay ' + how + ' once your racquet is strung. We return it once we have your payment.'}
                    {' '}If you drop your racquet off, you can also pay in cash in person.</li>
                {card && <li>Card payments are handled by Stripe. We never see or store your card details.</li>}
                <li>Discounts and promo codes apply to the restring price only, not to postage, and cannot be exchanged for cash.</li>
            </ul>

            <h2>4. Getting your racquet to us and back</h2>
            <ul>
                <li><b>By post:</b> you pay the cost of sending your racquet to us. Pack it well, pad the head and handle, and put a note with your order reference inside the parcel. We recommend a tracked service. Your racquet is your responsibility until it reaches us, and we will email you when it arrives.</li>
                <li><b>Return postage</b> is {formatPence(RETURN_POSTAGE_PENCE)} per order and is sent by a tracked service. We are responsible for your racquet until it is delivered to the address you gave us.</li>
                <li><b>Drop-off:</b> bring your racquet on the day you booked and quote your order reference. We will email you when it is ready to collect. Please collect it within 30 days of that email. If you cannot, let us know and we will hold it or post it back to you for the return postage price.</li>
                <li>Please remove anything you do not need us to keep, such as covers, bags and dampeners you do not want back. We are not responsible for items sent with a racquet that were not part of the order, apart from string you send for us to use.</li>
            </ul>

            <h2>5. Turnaround</h2>
            <p>We aim to string racquets within 2 working days of them arriving, and drop-off racquets are booked in for the day you choose. These are estimates, not guarantees. If we expect a longer delay we will email you, and you can cancel and get a full refund if the delay is not acceptable to you.</p>

            <h2>6. The condition of your racquet</h2>
            <p>Stringing puts a frame under high tension. We check every racquet before we start and will contact you first if we see cracks or other damage. A frame that is already cracked, worn or fatigued can fail during stringing or soon afterwards. We are not responsible for a failure caused by the existing condition of the frame, or by the age or wear of grommets and grips, unless we were careless.</p>

            <h2>7. Your right to cancel</h2>
            <ul>
                <li>Because you book online, you have the legal right to cancel within 14 days of your booking confirmation, without giving a reason.</li>
                <li>When you book, you ask us to start work as soon as your racquet arrives, which may be within those 14 days. If you cancel before we start stringing, we refund everything you have paid. If your racquet is already with us, we will post it back for the return postage price or you can collect it.</li>
                <li>Once your racquet has been strung, the service is complete and you can no longer cancel.</li>
                <li>To cancel, email {mail} with your order reference, or reply to any of our emails. We refund within 14 days of you cancelling, to the payment method you used.</li>
            </ul>

            <h2>8. If something is not right</h2>
            <p>If you are not happy with our work, email {mail} with your order reference as soon as you can, and within 14 days of getting your racquet back. If the fault is in our workmanship, for example the wrong string or tension, or strings that fail through a stringing fault, we will restring the racquet at no charge and cover the postage both ways. If that is not possible, we will refund you. Strings that break during normal play are not a fault: all strings wear and eventually break.</p>

            <h2>9. Our responsibility to you</h2>
            <ul>
                <li>If we damage or lose your racquet while it is our responsibility, we will repair it or pay you its fair market value at the time of the loss.</li>
                <li>Apart from that, our responsibility for any loss is limited to the price you paid for the order. We are not responsible for losses that were not foreseeable, or for business losses.</li>
                <li>Nothing in these terms limits our responsibility for death or personal injury caused by our negligence, for fraud, or for anything else the law does not allow us to limit. Nothing in these terms affects your legal rights as a consumer.</li>
            </ul>

            <h2>10. Events outside our control</h2>
            <p>We are not responsible for delays caused by events outside our reasonable control, such as postal disruption or illness. If one happens we will tell you, and you can cancel for a full refund of anything we have not yet done.</p>

            <h2>11. Your details</h2>
            <p>Our <Link href="/privacy">privacy notice</Link> explains how we use your personal information.</p>

            <h2>12. The law that applies</h2>
            <p>These terms are governed by the law of Northern Ireland. You can bring a claim in the courts of Northern Ireland, or, if you live elsewhere in the United Kingdom, in the courts where you live.</p>

            <h2>13. Changes to these terms</h2>
            <p>We may update these terms from time to time. The terms that apply to your order are the ones shown on this page when you booked.</p>
        </LegalPage>
    );
}
