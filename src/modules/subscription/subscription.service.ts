import Stripe from "stripe";
import { SubscriptionStatus } from "../../../generated/prisma/enums";
import { prisma } from "../../lib/prisma";
import { stripe } from "../../lib/stripe";
import config from "../../config";
import appError from "../../utils/appError";

const createCheckoutSession = async (userId: string) => {
  const transactionResult = await prisma.$transaction(async (tx) => {
    const user = await tx.user.findUniqueOrThrow({
      where: {
        id: userId,
      },
      include: {
        subscription: true,
      },
    });

    let stripeCustomerId = user.subscription?.stripeCustomerId;
    if (!stripeCustomerId) {
      const customer = await stripe.customers.create({
        email: user.email,
        name: user.name,
        metadata: {
          userId: user.id,
        },
      });
      stripeCustomerId = customer.id;
    }

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [
        {
          price: config.stripe_price_id,
          quantity: 1,
        },
      ],
      customer: stripeCustomerId,

      success_url: `${config.app_url}/subscription/success`,
      cancel_url: `${config.app_url}/subscription/cancel`,
      metadata: {
        userId: user.id,
      },
    });
    return session.url    
  });

  return {
    paymentUrl: transactionResult,
  }
};

// Stripe has more statuses than we do, so turn them into ours
const toOurStatus = (status: Stripe.Subscription.Status): SubscriptionStatus => {
  switch (status) {
    case "active":
    case "trialing":
      return SubscriptionStatus.ACTIVE;
    case "canceled":
      return SubscriptionStatus.CANCELED;
    default: // payment failed or never finished: past_due, unpaid, incomplete...
      return SubscriptionStatus.EXPIRED;
  }
};

// Events can arrive late or in the wrong order, so always ask Stripe for the latest data
const getLatestSubscription = async (subscriptionId: string) => {
  const subscription = await stripe.subscriptions.retrieve(subscriptionId);
  const periodEnd = subscription.items.data[0]?.current_period_end;
  if (!periodEnd) {
    throw new appError(500, "Stripe subscription has no period end");
  }

  return {
    stripeCustomerId: getId(subscription.customer),
    status: toOurStatus(subscription.status),
    currentPeriodEnd: new Date(periodEnd * 1000), // Stripe uses seconds, JavaScript uses milliseconds
  };
};

// Stripe sends either an id or the full object
const getId = (value: string | { id: string }) =>
  typeof value === "string" ? value : value.id;

// The user finished checkout: create their subscription, or update the old one
const handleCheckoutCompleted = async (session: Stripe.Checkout.Session) => {
  const userId = session.metadata?.userId;
  if (!userId || !session.subscription) {
    console.log(`Checkout session ${session.id} is not a user subscription, skipped`);
    return;
  }

  const data = await getLatestSubscription(getId(session.subscription));
  await prisma.subscription.upsert({
    where: { userId },
    create: { userId, ...data },
    update: data,
  });
};

// The subscription was renewed, changed or ended
const handleSubscriptionChanged = async (subscriptionId: string) => {
  const { stripeCustomerId, ...data } = await getLatestSubscription(subscriptionId);
  // updateMany does not throw if the row is not there yet (checkout creates it)
  await prisma.subscription.updateMany({
    where: { stripeCustomerId },
    data,
  });
};

export const subscriptionService = {
  createCheckoutSession,
  handleCheckoutCompleted,
  handleSubscriptionChanged,
};
