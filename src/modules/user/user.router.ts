
import { NextFunction, Router, Request,Response } from 'express';
import { userCreateController } from './user.controller';

import { jwtUtils } from '../../utils/jwt';
import config from '../../config';
import { userService } from './user.service';
import { JwtPayload } from 'jsonwebtoken';
import { Role } from '../../../generated/prisma/enums'
import httpStatus from 'http-status';
import { catchAsync } from '../../utils/catchAsync';
import { prisma } from '../../lib/prisma';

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

const router = Router();

router.post('/register', userCreateController.userRegister);
const auth=(...requiredRoles: Role[])=>{
    return catchAsync(async (req: Request, res: Response, next: NextFunction) => {
        const accessToken = req.cookies?.accessToken || req.headers?.authorization?.split(' ')[1] || req.headers?.authorization;

        if (!accessToken) {
            throw new Error("Access token is missing");
        }
        const verifyAccessToken = jwtUtils.verifyToken(accessToken, config.jwt_access_secret);
        if (typeof verifyAccessToken === "string") {
            throw new Error("Invalid access token");
        }

        const { email, name, id, role } = verifyAccessToken as JwtPayload;
        // const requiredRole = [Role.ADMIN, Role.USER, Role.AUTHOR ];

     if(!requiredRoles.includes(role as Role)) {
        return res.status(403).json({
            status: false,
            statusCode:httpStatus.FORBIDDEN,
            message: "You are not authorized to access this resource"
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
            message: "User not found"
        });
    }

   if (user.activeStatus==="BLOCKED") {
    return res.status(403).json({
        status: false,  
        statusCode: httpStatus.FORBIDDEN,
        message: "Your account is blocked. Please contact support."
    });
   }
   
     req.user = {email, name, id, role};
     next();

    })
}
router.get('/profile', auth(Role.ADMIN, Role.USER, Role.AUTHOR), userCreateController.getMyProfile);
router.put('/profile_update', auth(Role.ADMIN, Role.USER, Role.AUTHOR), userCreateController.updateMyProfile);
export const  userRouter = router;