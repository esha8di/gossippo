import { Request, Response, NextFunction } from "express";
import { Role } from "../../generated/prisma/enums";
import { jwtUtils } from "../utils/jwt";
import { catchAsync } from "../utils/catchAsync";
import { JwtPayload } from "jsonwebtoken";
import config from "../config";
import httpStatus from "http-status";
import { prisma } from "../lib/prisma";

/**
 * What: This adds a new box called `user` inside `req`.
 *
 * Why we need it:
 * - By default, `req` has no `user` in it.
 * - So TypeScript shows an error if we write `req.user = {...}`
 *   or `req.user.id`.
 * - This code tells TypeScript: "`req` can have a `user` now."
 *
 * How it works:
 * 1. The user logs in and gets a token. The token has id, name, email, role.
 * 2. The `auth` function below checks the token.
 * 3. If the token is good, it puts the user's info in `req.user`.
 * 4. Then the controller can use it, like `req.user!.id`
 *    (for example in updateMyProfile).
 *
 * Why `user?` (with ?):
 * - Some routes (like /register) do not use `auth`, so `req.user` is empty there.
 * - Use `req.user!` only on routes that have `auth(...)`.
 */
declare global {
  namespace Express {
    interface Request {
      user?: {
        email: string;
        name: string;
        id: string;
        role: Role;
      };
    }
  }
}
export const auth = (...requiredRoles: Role[]) => {
  return catchAsync(async (req: Request, res: Response, next: NextFunction) => {
    const accessToken =
      req.cookies?.accessToken ||
      req.headers?.authorization?.split(" ")[1] ||
      req.headers?.authorization;

    if (!accessToken) {
      throw new Error("Access token is missing");
    }
    const verifyAccessToken = jwtUtils.verifyToken(
      accessToken,
      config.jwt_access_secret,
    );
    if (typeof verifyAccessToken === "string") {
      throw new Error("Invalid access token");
    }

    const { email, name, id, role } = verifyAccessToken as JwtPayload;
    console.log(role, "role from token");
    // const requiredRole = [Role.ADMIN, Role.USER, Role.AUTHOR ];

    if (!requiredRoles.includes(role as Role)) {
      return res.status(403).json({
        status: false,
        statusCode: httpStatus.FORBIDDEN,
        message: "You are not authorized to access this resource",
      });
    }

    const user = await prisma.user.findUnique({
      where: {
        id: id as string,
      },
    });
    if (!user) {
      return res.status(404).json({
        status: false,
        statusCode: httpStatus.NOT_FOUND,
        message: "User not found",
      });
    }

    if (user.activeStatus === "BLOCKED") {
      return res.status(403).json({
        status: false,
        statusCode: httpStatus.FORBIDDEN,
        message: "Your account is blocked. Please contact support.",
      });
    }

    req.user = { email, name, id, role };
    next();
  });
};
