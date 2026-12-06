/* eslint-disable react/no-unescaped-entities */
import LegalPage from '@/components/globals/legalPage';
import { business } from '@/lib/business';
import { cardEnabled } from '@/lib/stripe';

export async function getServerSideProps() {
    const b = business();
    return { props: { name: b.name, trader: b.traderName, email: b.contactEmail, address: b.postalAddress, card: cardEnabled() } };
}

export default function Privacy({ name, trader, email, address, card }) {
    const mail = <a href={'mailto:' + email}>{email}</a>;
    return (
        <LegalPage title="Privacy notice" updated="6 December 2026" path="/privacy" description="How StringBox uses the personal details you give when you book a restring or contact us, how long we keep them and your rights.">
            <p>{name} restrings racquets that are sent by post or dropped off in person. This notice explains what personal information we collect when you use this website, why we need it and what we do with it.</p>

            <h2>Who is responsible for your information</h2>
            <p>{name}{trader ? <> ({trader})</> : null} is the data controller for the information you give us. Our address is {address.join(', ')}. You can contact us about your information at {mail}.</p>

            <h2>What we collect</h2>
            <ul>
                <li><b>When you book:</b> your name, email address, phone number if you give one, your return address for postal orders, and the details of your order, such as your racquet, string and tension.</li>
                <li><b>When you contact us:</b> your name, email address and your message.</li>
                {card && <li><b>When you pay by card:</b> the payment is taken by Stripe. We never see or store your card number. Stripe tells us the payment has gone through.</li>}
                <li><b>When you use the site:</b> our hosting provider keeps short-lived technical logs, including IP addresses, to keep the site running and to protect it from abuse.</li>
            </ul>

            <h2>Why we use it, and our legal basis</h2>
            <ul>
                <li><b>To carry out your order</b>: stringing your racquet, sending it back and keeping you updated by email. We need this information to perform our contract with you.</li>
                <li><b>To answer your questions</b>, which is in our legitimate interest and yours.</li>
                <li><b>To keep the records the law requires</b>, such as records of sales for tax.</li>
                <li><b>To keep the site secure</b> and stop spam, which is in our legitimate interest.</li>
                <li><b>To send restring reminders and occasional offers</b>, only if you tick the box for them when you book. Our legal basis is your consent.</li>
            </ul>
            <p>If you tick that box, we email you when your strings are likely to be due and, now and then, with an offer. Every one of these emails has an unsubscribe link, and you can also unsubscribe by replying to any email or writing to {mail}. Unsubscribing does not affect emails about an order you book. We never sell or share your details for anyone else's marketing.</p>

            <h2>Who else handles it</h2>
            <ul>
                <li>The courier that returns your racquet receives your name and address.</li>
                <li>Our website host, which also forwards email sent to our address (Cloudflare), our database provider (Turso) and our email provider (Resend) store or process information for us, under contracts that require them to protect it.</li>
                {card && <li>Stripe processes card payments as an independent controller, under its own <a href="https://stripe.com/gb/privacy" target="_blank" rel="noopener noreferrer">privacy policy</a>.</li>}
            </ul>
            <p>Some of these providers are based in, or use servers in, the United States. Where information leaves the UK, it is protected by the safeguards UK law requires, such as the UK International Data Transfer Addendum or the UK–US data bridge.</p>

            <h2>How long we keep it</h2>
            <p>We keep order records for six years after the end of the tax year they belong to, because the law requires it, and then delete them. Messages sent through the contact form are deleted within 12 months of the conversation ending. If you agreed to reminders and offers, we use your details for them until you unsubscribe; after that we keep only your email address on a do-not-email list, so we never email you by mistake.</p>

            <h2>Cookies</h2>
            <p>This website does not use tracking or advertising cookies, so we do not ask you to accept any. The only cookie it sets keeps the owner signed in to the order system. Stripe's checkout page may set its own cookies to process payments and prevent fraud. We count page visits with Cloudflare Web Analytics, which uses no cookies, does not identify you and only gives us totals, such as how many people visited a page.</p>

            <h2>Your rights</h2>
            <p>You can ask us for a copy of the information we hold about you, ask us to correct it, ask us to delete it where we no longer need it, or object to how we use it. Email {mail} and we will reply within one month. If you are unhappy with how we have handled your information, you can complain to the Information Commissioner's Office at <a href="https://ico.org.uk" target="_blank" rel="noopener noreferrer">ico.org.uk</a>.</p>
        </LegalPage>
    );
}
