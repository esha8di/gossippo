import { prisma } from "../../lib/prisma";
import { stripe } from "../../lib/stripe";
import config from "../../config";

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

export const subscriptionService = {
  createCheckoutSession,
};
