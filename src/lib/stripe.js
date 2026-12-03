import Stripe from 'stripe';
import { orderUrl } from './orders';

// Card payments are on only when a Stripe secret key is set. Without one the
// site falls back to bank transfer and never shows a card button.
export function cardEnabled() {
    return Boolean(process.env.STRIPE_SECRET_KEY);
}

export function getStripe() {
    if (!cardEnabled()) return null;
    if (!globalThis.__stringboxStripe || globalThis.__stringboxStripeKey !== process.env.STRIPE_SECRET_KEY) {
        globalThis.__stringboxStripe = new Stripe(process.env.STRIPE_SECRET_KEY);
        globalThis.__stringboxStripeKey = process.env.STRIPE_SECRET_KEY;
    }
    return globalThis.__stringboxStripe;
}

// Stripe's hosted checkout page. The amount always comes from the saved order.
export async function createCheckout(order, base) {
    const link = orderUrl(base, order);
    const session = await getStripe().checkout.sessions.create({
        mode: 'payment',
        client_reference_id: order.ref,
        customer_email: order.email,
        metadata: { ref: order.ref },
        payment_intent_data: { description: 'StringBox restring ' + order.ref, metadata: { ref: order.ref } },
        line_items: [{
            quantity: 1,
            price_data: {
                currency: 'gbp',
                unit_amount: order.total_pence,
                product_data: { name: 'Racquet restring, order ' + order.ref },
            },
        }],
        success_url: link + '&session_id={CHECKOUT_SESSION_ID}',
        cancel_url: link + '&cancelled=1',
    });
    return session.url;
}

// True only when this Stripe session is a completed payment for exactly this order.
export function sessionPaysOrder(session, order) {
    return Boolean(session)
        && session.payment_status === 'paid'
        && session.metadata && session.metadata.ref === order.ref
        && session.currency === 'gbp'
        && session.amount_total === order.total_pence;
}
