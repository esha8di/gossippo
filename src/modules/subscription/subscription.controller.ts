import { Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendRespons";
import { subscriptionService } from "./subscription.service";

// POST /app/subscriptions/checkout  (USER, ADMIN, AUTHOR)
const createCheckoutSession = catchAsync(async (req: Request, res: Response) => {
    const userId = req.user!.id;
    const result = await subscriptionService.createCheckoutSession(userId);

    sendResponse(res, {
        status: true,
        statusCode: 200,
        message: "Checkout session created successfully",
        data: result,
    });
});

export const subscriptionController = {
    createCheckoutSession,
};
