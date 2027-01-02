# Lib

**What is lib?** The place where we connect to outside services, like the database and Stripe. We set up each connection once and import it everywhere.

| File | In one line |
|---|---|
| `prisma.ts` | Connects to the PostgreSQL database |
| `stripe.ts` | Connects to Stripe for payments |

**lib or utils?** `lib` is for connections to outside services. `utils` is for our own small helper functions.

---

## 1. prisma

**What it does:** creates one Prisma client using `DATABASE_URL` from `.env`.

**Why only one:** each client opens its own database connections. If every file made a new one, the database could run out of connections.

**Why `PrismaPg`:** in Prisma 7, the client needs an adapter to talk to the database. `PrismaPg` is the one for PostgreSQL.

**How to use:**
```ts
import { prisma } from "../../lib/prisma";

const user = await prisma.user.findUnique({ where: { id } });
```

**Used in:** services (all database work), `middleware/auth.ts` (finds the user) and `server.ts` (connects when the app starts).

After changing a table, run `npx prisma generate`, or the client won't know about the change.

---

## 2. stripe

**What it does:** creates one Stripe client using `STRIPE_SECRET_KEY` from `.env`.

**Why:** the secret key is used in one place only, and every file shares the same client.

**How to use:**
```ts
import { stripe } from "../../lib/stripe";

const customer = await stripe.customers.create({ email: user.email });
```

Use `stripe` (small s), which is our client. `Stripe` (capital S) is the class from the package, and `Stripe.customers` doesn't work.

**Used in:**
- `subscription.service.ts`: creates the customer and the checkout page
- `stripe.service.ts`: checks that a webhook really came from Stripe

See `stripe.md` for the full Stripe setup.

---

## Adding a new service

For example, to send emails or upload images:
1. Put its secret key in `.env`
2. Read the key in `src/config/index.ts`
3. Create the client in a new file in `src/lib/` and export it
4. Import it in your services

Never write a secret key directly in the code.
