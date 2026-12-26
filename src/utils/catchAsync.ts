import { Request, Response, NextFunction } from "express";

export const catchAsync = (fn: Function) => {
    return async (req: Request, res: Response, next: NextFunction) => {
        try {
            await fn(req, res, next);
        } catch (error) {
            // handled by the global error handler in app.ts
            next(error);
        }
    };
};
