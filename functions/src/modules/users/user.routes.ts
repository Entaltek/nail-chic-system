import { Router, Request, Response } from 'express';
import * as admin from 'firebase-admin';
import { SUPER_ADMIN_EMAIL } from '../../config/admin';
import { requireSuperAdmin } from '../../middlewares/auth';

const router = Router();

router.get('/', requireSuperAdmin, async (req: Request, res: Response) => {
  try {
    const listUsersResult = await admin.auth().listUsers();
    const users = listUsersResult.users
      .filter(user => user.email?.toLowerCase() !== SUPER_ADMIN_EMAIL)
      .map(user => ({
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
      }));

    res.status(200).json({
      status: 'success',
      data: users,
    });
  } catch (error: any) {
    res.status(500).json({
      status: 'error',
      message: error.message,
    });
  }
});

export default router;
