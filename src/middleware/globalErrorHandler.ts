import { NextFunction, Request, Response } from "express";
import httpStatus from "http-status";
import { handlePrismaError } from "../utils/handlePrismaError";

// Express only treats this as an error handler if it has all 4 parameters
export const globalErrorHandler = (err: any, req: Request, res: Response, next: NextFunction) => {
    // the full error and stack are logged here
    console.error(err);

    if (res.headersSent) {
        return next(err);
    }

    const prismaError = handlePrismaError(err);
    const statusCode = prismaError?.statusCode || err?.statusCode || httpStatus.INTERNAL_SERVER_ERROR;
    const message = prismaError?.message || err?.message || "Internal Server Error";

    res.status(statusCode).json({
        status: false,
        statusCode,
        message,
        // the original Prisma error, to help while developing. Hidden in production
        ...(prismaError && process.env.NODE_ENV !== "production" && {
            error: { name: err.name, code: err.code, message: err.message },
        }),
    });
};
