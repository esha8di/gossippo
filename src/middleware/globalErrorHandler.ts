import { NextFunction, Request, Response } from "express";
import httpStatus from "http-status";

// Express only treats this as an error handler if it has all 4 parameters
export const globalErrorHandler = (err: any, req: Request, res: Response, next: NextFunction) => {
    console.error(err);

    if (res.headersSent) {
        return next(err);
    }

    const statusCode = err?.statusCode || httpStatus.INTERNAL_SERVER_ERROR;
    res.status(statusCode).json({
        status: false,
        statusCode,
        message: err?.message || "Internal Server Error",
        // never expose the stack trace to clients in production
        ...(process.env.NODE_ENV !== "production" && { stack: err?.stack }),
    });
};
