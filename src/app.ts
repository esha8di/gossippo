import cookieParser from "cookie-parser";
import cors from "cors";
import express, { Application, Request, Response } from "express"
import config from "./config";
import  { userRouter } from "./modules/user/user.router";
import {authRouter} from "./modules/auth/auth.router";
import { postsRouter } from "./modules/posts/post.router";
import { commentsRouter } from "./modules/comments/comment.router";
import { subscriptionRouter } from "./modules/subscription/subscription.router";
import { notFound } from "./middleware/notFound";
import { globalErrorHandler } from "./middleware/globalErrorHandler";
import { stripe } from "./lib/stripe";


const app:Application = express();

app.use(cors({
    origin: config.app_url,
    credentials: true
}));

// Stripe needs the raw body to check the signature, so keep this above express.json()
app.post("/webhook", express.raw({ type: "application/json" }), (request: Request, response: Response) => {
    let event;

    try {
        // Verify that the request really came from Stripe
        event = stripe.webhooks.constructEvent(
            request.body,
            request.headers["stripe-signature"] as string,
            config.stripe_webhook_secret
        );
    } catch (err) {
        console.error("Webhook signature verification failed.", err);
        return response.sendStatus(400);
    }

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

    // Return a response to acknowledge receipt of the event
    response.json({ received: true });
});

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.get("/", (req:Request,res:Response) => {
    res.send("Hello, World! I am Esha")
})

app.use("/app/users", userRouter);
app.use("/app/auth", authRouter);
app.use("/app/posts", postsRouter);
app.use("/app/comments", commentsRouter);
app.use("/app/subscriptions", subscriptionRouter);

// These must stay after all routes, with the error handler last
app.use(notFound);
app.use(globalErrorHandler);

export default app;
