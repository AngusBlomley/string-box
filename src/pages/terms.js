/* eslint-disable react/no-unescaped-entities */
import LegalPage from '@/components/globals/legalPage';
import { business, paymentTiming } from '@/lib/business';
import { cardEnabled } from '@/lib/stripe';

export async function getServerSideProps() {
    const b = business();
    return { props: { name: b.name, email: b.ownerEmail, timing: paymentTiming(), card: cardEnabled() } };
}

export default function Terms({ name, email, timing, card }) {
    const how = card ? 'by card or by bank transfer' : 'by bank transfer';
    return (
        <LegalPage title="Terms of service" updated="3 December 2026">
            <p>These terms apply when you book a restring with {name} through this website.</p>

            <h2>Booking and payment</h2>
            <ul>
                <li>The price shown when you book is the price you pay. It includes the string, unless you send your own, and the labour.</li>
                <li>{timing === 'upfront'
                    ? 'You pay ' + how + ' after booking. We start work once we have both your payment and your racquet.'
                    : 'You pay ' + how + ' once your racquet is strung. We return it once we have your payment.'}</li>
                <li>For postal orders the cost of sending your racquet to us is yours. Tracked return postage is charged at the price shown when you book.</li>
            </ul>

            <h2>Sending us your racquet</h2>
            <ul>
                <li>Pack your racquet well and put a note with your order reference inside the parcel. We recommend a tracked service.</li>
                <li>Your racquet is your responsibility until it reaches us. We will email you when it arrives.</li>
                <li>We return racquets by a tracked service and are responsible for them until they are delivered to you.</li>
            </ul>

            <h2>The condition of your racquet</h2>
            <p>Stringing puts a frame under high tension. We check every racquet before we start and will contact you first if we see cracks or damage. A frame that is already cracked, worn or fatigued can fail during stringing or soon afterwards, and we cannot accept responsibility for a failure caused by the condition of the frame.</p>

            <h2>Cancelling</h2>
            <ul>
                <li>You can cancel at any time before we start stringing and we will refund what you have paid for the restring. If your racquet is already with us, we will return it and you pay the return postage.</li>
                <li>Once your racquet has been strung the service has been carried out and cannot be cancelled.</li>
            </ul>

            <h2>If something is wrong</h2>
            <p>If you are not happy with our work, email <a href={'mailto:' + email}>{email}</a> with your order reference as soon as you can. If the fault is in our workmanship we will restring the racquet at no charge. Nothing in these terms affects your legal rights as a consumer.</p>
        </LegalPage>
    );
}
