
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
import { auth } from '../../middleware/auth';



const router = Router();

router.post('/register', userCreateController.userRegister);

router.get('/profile', auth(Role.ADMIN, Role.USER, Role.AUTHOR), userCreateController.getMyProfile);
router.put('/profile_update', auth(Role.ADMIN, Role.USER, Role.AUTHOR), userCreateController.updateMyProfile);
export const  userRouter = router;