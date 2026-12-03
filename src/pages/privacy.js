/* eslint-disable react/no-unescaped-entities */
import LegalPage from '@/components/globals/legalPage';
import { business } from '@/lib/business';
import { cardEnabled } from '@/lib/stripe';

export async function getServerSideProps() {
    const b = business();
    return { props: { name: b.name, email: b.ownerEmail, card: cardEnabled() } };
}

export default function Privacy({ name, email, card }) {
    return (
        <LegalPage title="Privacy notice" updated="3 December 2026">
            <p>{name} restrings racquets sent by post or dropped off in person. This notice explains what personal information we collect when you use this website, why we need it and what we do with it.</p>

            <h2>What we collect</h2>
            <ul>
                <li><b>When you book:</b> your name, email address, phone number if you give one, your return address for postal orders, and the details of your order.</li>
                <li><b>When you contact us:</b> your name, email address and your message.</li>
                {card && <li><b>When you pay by card:</b> the payment is taken by Stripe. We never see or store your card number. Stripe tells us only that the payment succeeded.</li>}
            </ul>

            <h2>Why we use it</h2>
            <ul>
                <li>To carry out your order: stringing your racquet, sending it back and keeping you updated by email.</li>
                <li>To answer your questions.</li>
                <li>To keep the business records the law requires, such as records of sales.</li>
            </ul>
            <p>We do not use your details for marketing and we do not sell or share them for anyone else's marketing.</p>

            <h2>Who else handles it</h2>
            <ul>
                <li>The courier that returns your racquet receives your name and address.</li>
                <li>The companies that host this website and send our emails process the information on our behalf.</li>
                {card && <li>Stripe processes card payments.</li>}
            </ul>

            <h2>How long we keep it</h2>
            <p>We keep order records for as long as we need them for tax and accounting, and then delete them. Messages sent through the contact form are deleted once the conversation is finished.</p>

            <h2>Cookies</h2>
            <p>This website does not use tracking or advertising cookies. The only cookie it sets is one that keeps the owner signed in to the order system.</p>

            <h2>Your rights</h2>
            <p>You can ask us for a copy of the information we hold about you, ask us to correct it, or ask us to delete it where we no longer need it. Email <a href={'mailto:' + email}>{email}</a>. If you are unhappy with how we have handled your information you can complain to the Information Commissioner's Office at ico.org.uk.</p>
        </LegalPage>
    );
}
