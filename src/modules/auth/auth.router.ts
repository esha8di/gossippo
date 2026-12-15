
import { Router } from 'express';
import { authController } from './auth.controller';




const router = Router();

router.get('/login', authController.userLogin);
router.post('/refresh-token', authController.refreshToken);
export const  authRouter = router;