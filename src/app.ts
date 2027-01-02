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
import { stripeController } from "./modules/stripe/stripe.controller";


const app:Application = express();

app.use(cors({
    origin: config.app_url,
    credentials: true
}));

// Stripe needs the raw body to check the signature, so keep this above express.json()
app.post("/webhook", express.raw({ type: "application/json" }), stripeController.handleWebhook);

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
