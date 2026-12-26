import { Request, Response } from "express";
import httpStatus from "http-status";

// Runs when no route matched
export const notFound = (req: Request, res: Response) => {
    res.status(httpStatus.NOT_FOUND).json({
        status: false,
        statusCode: httpStatus.NOT_FOUND,
        message: `Route not found: ${req.method} ${req.originalUrl}`,
    });
};
