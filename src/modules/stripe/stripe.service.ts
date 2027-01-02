import Stripe from "stripe";
import config from "../../config";
import { stripe } from "../../lib/stripe";
import appError from "../../utils/appError";
import { subscriptionService } from "../subscription/subscription.service";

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
        // Creation: the user finished checkout, so save their subscription
        case "checkout.session.completed":
            await subscriptionService.handleCheckoutCompleted(event.data.object);
            break;
        // Update: the subscription was renewed or changed, or a payment failed
        case "customer.subscription.updated":
            await subscriptionService.handleSubscriptionChanged(event.data.object.id);
            break;
        // Deletion: the subscription ended, so its status becomes CANCELED
        case "customer.subscription.deleted":
            await subscriptionService.handleSubscriptionChanged(event.data.object.id);
            break;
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
