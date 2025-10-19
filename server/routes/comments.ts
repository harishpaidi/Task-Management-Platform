import { Router } from 'express';
import { db } from '../db';
import { comments, tasks } from '@shared/schema';
import { insertCommentSchema, updateCommentSchema } from '@shared/schema';
import { eq, and, isNull } from 'drizzle-orm';
import { requireAuth } from '../middleware/auth';

const router = Router();

// Fixed route: /api/tasks/:taskId/comments instead of /api/comments/tasks/:taskId/comments
router.get('/:taskId/comments', requireAuth, async (req, res, next) => {
  try {
    const taskExists = await db.query.tasks.findFirst({
      where: and(eq(tasks.id, req.params.taskId), isNull(tasks.deletedAt)),
    });

    if (!taskExists) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const taskComments = await db.query.comments.findMany({
      where: eq(comments.taskId, req.params.taskId),
      with: {
        // Must use the user relation to fetch user details for display
        user: {
          columns: {
            id: true,
            name: true,
            email: true,
            avatar: true,
          },
        },
      },
      orderBy: (comments, { asc }) => [asc(comments.createdAt)],
    });

    res.json(taskComments);
  } catch (error) {
    next(error);
  }
});

router.post('/', requireAuth, async (req, res, next) => {
  try {
    const validatedData = insertCommentSchema.parse(req.body);
    const now = new Date();

    const taskExists = await db.query.tasks.findFirst({
      where: and(eq(tasks.id, validatedData.taskId), isNull(tasks.deletedAt)),
    });

    if (!taskExists) {
      return res.status(404).json({ message: 'Task not found' });
    }

    // Insert new comment record
    const [insertedComment] = await db
      .insert(comments)
      .values({
        ...validatedData,
        userId: req.session.userId!,
        createdAt: now, // Explicit date initialization for robustness
        updatedAt: now, // Explicit date initialization for robustness
      })
      .returning();

    // Fetch the full comment object including user details for immediate client update
    const insertedCommentWithUser = await db.query.comments.findFirst({
        where: eq(comments.id, insertedComment.id),
        with: {
            user: {
                columns: { id: true, name: true, email: true, avatar: true },
            }
        }
    });

    // Return the fetched object. This resolves the client issue by providing the full entity.
    res.status(201).json(insertedCommentWithUser);
  } catch (error) {
    next(error);
  }
});

router.patch('/:id', requireAuth, async (req, res, next) => {
  try {
    const validatedData = updateCommentSchema.parse({ ...req.body, id: req.params.id });
    const now = new Date();

    const { id, content } = validatedData;

    const [updatedComment] = await db
      .update(comments)
      .set({
        content,
        updatedAt: now,
      })
      .where(and(
        eq(comments.id, id),
        eq(comments.userId, req.session.userId!)
      ))
      .returning();

    if (!updatedComment) {
      return res.status(404).json({ message: 'Comment not found or unauthorized' });
    }

    res.json(updatedComment);
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const [deletedComment] = await db
      .delete(comments)
      .where(and(
        eq(comments.id, req.params.id),
        eq(comments.userId, req.session.userId!)
      ))
      .returning();

    if (!deletedComment) {
      return res.status(404).json({ message: 'Comment not found or unauthorized' });
    }

    res.json({ message: 'Comment deleted successfully' });
  } catch (error) {
    next(error);
  }
});

export default router;
