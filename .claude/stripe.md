# Stripe setup steps

## Part 1: Stripe setup

1. **Create a product in Stripe.** In the Stripe Dashboard (test mode), open Product catalog and add a product with a **recurring** price.
2. **Copy two values from Stripe:**
   - Secret key: starts with `sk_test_`
   - Price ID: starts with `price_` (not the product ID, `prod_`)
3. **Install the package:**
   ```bash
   npm install stripe
   ```
4. **Add the values to `.env`:**
   ```env
   STRIPE_SECRET_KEY=sk_test_xxx
   STRIPE_PRICE_ID=price_xxx
   ```
5. **Read them in `src/config/index.ts`:**
   ```ts
   stripe_secret_key : process.env.STRIPE_SECRET_KEY!,
   stripe_price_id : process.env.STRIPE_PRICE_ID!,
   ```
6. **Create the Stripe client in `src/lib/stripe.ts`:**
   ```ts
   export const stripe = new Stripe(config.stripe_secret_key);
   ```
7. **Create the subscription table.** Add `prisma/schema/subscription.prisma` and the `SubscriptionStatus` enum (`ACTIVE`, `CANCELED`, `EXPIRED`), then run:
   ```bash
   npx prisma migrate dev --name subscription
   npx prisma generate
   ```
8. **Create the subscription module** in `src/modules/subscription/`: router, controller and service.
9. **Write `createCheckoutSession` in the service:**
   - Find the user
   - Create a Stripe customer if the user has none
   - Create a checkout session with `mode: "subscription"` and the price ID
   - Put `userId` in `metadata`
   - Return the payment link as `paymentUrl`
10. **Add the router in `src/app.ts`:**
    ```ts
    app.use("/app/subscriptions", subscriptionRouter);
    ```
    The checkout route is `POST /app/subscriptions/checkout` (login needed).

## Part 2: Webhook setup

1. **Install the Stripe CLI** and log in:
   ```bash
   stripe login
   ```
2. **Add the script to `package.json`:**
   ```json
   "stripe:webhook": "stripe listen --events checkout.session.completed,customer.subscription.updated,customer.subscription.deleted,payment_intent.succeeded,payment_method.attached --forward-to localhost:5000/webhook"
   ```
3. **Run it and copy the secret** it prints (starts with `whsec_`):
   ```bash
   npm run stripe:webhook
   ```
4. **Add the secret to `.env`:**
   ```env
   STRIPE_WEBHOOK_SECRET=whsec_xxx
   ```
5. **Read it in `src/config/index.ts`:**
   ```ts
   stripe_webhook_secret : process.env.STRIPE_WEBHOOK_SECRET!,
   ```
6. **Add the `/webhook` route in `src/app.ts`:**
   - Keep it **above** `express.json()`, because Stripe needs the raw body
   - Use `express.raw({ type: "application/json" })`
   - The route calls `stripeController.handleWebhook`
   - `src/modules/stripe/stripe.controller.ts`: gets the request and replies with `sendResponse` (status 200)
   - `src/modules/stripe/stripe.service.ts`: checks the signature with `stripe.webhooks.constructEvent(...)` and handles each event in `switch (event.type)`
7. **Restart the server** so it reads the new `.env` values.

## Part 3: Test it

1. Terminal 1: `npm run dev`
2. Terminal 2: `npm run stripe:webhook`
3. Log in, then call `POST /app/subscriptions/checkout`
4. Open the `paymentUrl` from the response
5. Pay with card `4242 4242 4242 4242`, any future date and any CVC
6. Terminal 2 should show the events with `[200]`

## Common errors

| Error | Fix |
|---|---|
| `Cannot find module 'stripe'` | Run `npm install stripe` |
| `No such price: 'prod_...'` | Use the price ID (`price_...`), not the product ID |
| `payment_method_types does not exist` | Remove it, or use `allowed_payment_method_types` |
| `must specify events to forward` | Add `--events` to the `stripe listen` command |
| Webhook returns 404 | The `--forward-to` URL must match the route: `/webhook` |
| `Invalid webhook signature` | Copy the `whsec_` secret again and restart the server |

## Still to do

- [ ] Write the code for `payment_intent.succeeded` and `payment_method.attached` if needed (both are empty `TODO`s now)
- [x] Save the subscription after payment (`checkout.session.completed`)
- [x] Update the subscription when it renews or changes (`customer.subscription.updated`)
- [x] Mark the subscription `CANCELED` when it ends (`customer.subscription.deleted`)
- [ ] Stop users who are already `ACTIVE` from paying again
