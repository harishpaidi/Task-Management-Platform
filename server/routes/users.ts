import { Router } from 'express';
import { db } from '../db';
import { users } from '@shared/schema';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const allUsers = await db.query.users.findMany({
      columns: {
        id: true,
        name: true,
        email: true,
        avatar: true,
        createdAt: true,
      },
      orderBy: (users, { asc }) => [asc(users.name)],
    });

    res.json(allUsers);
  } catch (error) {
    next(error);
  }
});

export default router;
