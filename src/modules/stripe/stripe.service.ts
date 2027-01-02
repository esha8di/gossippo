import Stripe from "stripe";
import config from "../../config";
import { stripe } from "../../lib/stripe";
import appError from "../../utils/appError";

// Verify that the request really came from Stripe
const verifyEvent = (rawBody: Buffer, signature: string): Stripe.Event => {
    try {
        return stripe.webhooks.constructEvent(rawBody, signature, config.stripe_webhook_secret);
    } catch (err) {
        console.error(err);
        throw new appError(400, "Invalid webhook signature");
    }
};

const handleWebhookEvent = async (rawBody: Buffer, signature: string) => {
    const event = verifyEvent(rawBody, signature);

    switch (event.type) {
        case "payment_intent.succeeded":
            // TODO: define and call a function to handle the event payment_intent.succeeded
            break;
        case "payment_method.attached":
            // TODO: define and call a function to handle the event payment_method.attached
            break;
        default:
            console.log(`Unhandled event type ${event.type}`);
    }
};

export const stripeService = {
    handleWebhookEvent,
};
