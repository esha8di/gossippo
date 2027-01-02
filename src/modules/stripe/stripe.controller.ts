import { Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync";
import { stripeService } from "./stripe.service";
import { sendResponse } from "../../utils/sendRespons";

// POST /webhook  (called by Stripe, not by users)
const handleWebhook = catchAsync(async (req: Request, res: Response) => {
    const signature = req.headers["stripe-signature"] as string;
    await stripeService.handleWebhookEvent(req.body, signature);

    // Return a response to acknowledge receipt of the event
   sendResponse(res, {
        status: true,
        statusCode: 200,
        message: "Webhook received successfully",
        data: null,
    });
});

export const stripeController = {
    handleWebhook,
};
