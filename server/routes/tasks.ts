import { Router } from 'express';
import { db } from '../db';
import { tasks, users, comments, files } from '@shared/schema';
import { insertTaskSchema, updateTaskSchema } from '@shared/schema';
import { eq, and, isNull, or, ilike, desc, asc, sql, count } from 'drizzle-orm';
import { requireAuth } from '../middleware/auth';

const router = Router();

const toDateOrNull = (value?: string | null) => {
  if (value === undefined) {
    return undefined;
  }

  if (value === null || value === "") {
    return null;
  }

  const parsedDate = new Date(value);
  if (Number.isNaN(parsedDate.getTime())) {
    const error = new TypeError("Invalid due date format");
    error.name = "InvalidDueDateError";
    throw error;
  }

  return parsedDate;
};

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const {
      page = '1',
      limit = '20',
      search,
      status,
      priority,
      sortBy = 'createdAt',
    } = req.query;

    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const offset = (pageNum - 1) * limitNum;

    let conditions = [isNull(tasks.deletedAt)];

    if (search) {
      conditions.push(
        or(
          ilike(tasks.title, `%${search}%`),
          ilike(tasks.description, `%${search}%`)
        )!
      );
    }

    if (status && status !== 'all') {
      conditions.push(eq(tasks.status, status as string));
    }

    if (priority && priority !== 'all') {
      conditions.push(eq(tasks.priority, priority as string));
    }

    const where = and(...conditions);

    let orderBy;
    const sortField = (sortBy as string).replace('-', '');
    const isDesc = (sortBy as string).startsWith('-');

    switch (sortField) {
      case 'title':
        orderBy = isDesc ? desc(tasks.title) : asc(tasks.title);
        break;
      case 'dueDate':
        orderBy = isDesc ? desc(tasks.dueDate) : asc(tasks.dueDate);
        break;
      case 'priority':
        orderBy = isDesc ? desc(tasks.priority) : asc(tasks.priority);
        break;
      default:
        orderBy = isDesc ? desc(tasks.createdAt) : asc(tasks.createdAt);
    }

    const [totalResult] = await db
      .select({ count: count() })
      .from(tasks)
      .where(where);

    const tasksList = await db
      .select({
        id: tasks.id,
        title: tasks.title,
        description: tasks.description,
        status: tasks.status,
        priority: tasks.priority,
        dueDate: tasks.dueDate,
        tags: tasks.tags,
        assignedTo: tasks.assignedTo,
        createdBy: tasks.createdBy,
        createdAt: tasks.createdAt,
        updatedAt: tasks.updatedAt,
        assignedToUser: users,
        createdByUser: {
          id: sql`${users.id}`.as('created_by_user_id'),
          name: sql`${users.name}`.as('created_by_user_name'),
          email: sql`${users.email}`.as('created_by_user_email'),
        },
        commentsCount: sql<number>`(SELECT COUNT(*) FROM ${comments} WHERE ${comments.taskId} = ${tasks.id})`,
        filesCount: sql<number>`(SELECT COUNT(*) FROM ${files} WHERE ${files.taskId} = ${tasks.id})`,
      })
      .from(tasks)
      .leftJoin(users, eq(tasks.assignedTo, users.id))
      .where(where)
      .orderBy(orderBy)
      .limit(limitNum)
      .offset(offset);

    res.json({
      tasks: tasksList.map(task => ({
        ...task,
        createdByUser: {
          id: task.createdByUser.id,
          name: task.createdByUser.name,
          email: task.createdByUser.email,
        }
      })),
      total: totalResult.count,
      page: pageNum,
      limit: limitNum,
    });
  } catch (error) {
    next(error);
  }
});

router.get('/recent', requireAuth, async (req, res, next) => {
  try {
    const recentTasks = await db.query.tasks.findMany({
      where: isNull(tasks.deletedAt),
      orderBy: desc(tasks.updatedAt),
      limit: 10,
      columns: {
        id: true,
        title: true,
        status: true,
        priority: true,
        dueDate: true,
      },
    });

    res.json(recentTasks);
  } catch (error) {
    next(error);
  }
});

router.get('/:id', requireAuth, async (req, res, next) => {
  try {
    const task = await db.query.tasks.findFirst({
      where: and(eq(tasks.id, req.params.id), isNull(tasks.deletedAt)),
      with: {
        assignedToUser: true,
        createdByUser: true,
      },
    });

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const [commentsCountResult] = await db
      .select({ count: count() })
      .from(comments)
      .where(eq(comments.taskId, task.id));

    const [filesCountResult] = await db
      .select({ count: count() })
      .from(files)
      .where(eq(files.taskId, task.id));

    res.json({
      ...task,
      commentsCount: commentsCountResult.count,
      filesCount: filesCountResult.count,
    });
  } catch (error) {
    next(error);
  }
});

router.post('/', requireAuth, async (req, res, next) => {
  try {
    const validatedData = insertTaskSchema.parse(req.body);

    const [task] = await db
      .insert(tasks)
      .values({
        ...validatedData,
        dueDate: toDateOrNull(validatedData.dueDate),
        createdBy: req.session.userId!,
      })
      .returning();

    res.status(201).json(task);
  } catch (error) {
    next(error);
  }
});

router.post('/bulk', requireAuth, async (req, res, next) => {
  try {
    const { tasks: tasksData } = req.body;

    if (!Array.isArray(tasksData) || tasksData.length === 0) {
      return res.status(400).json({ message: 'Tasks array is required' });
    }

    const validatedTasks = tasksData.map(taskData => 
      insertTaskSchema.parse(taskData)
    );

    const createdTasks = await db
      .insert(tasks)
      .values(
        validatedTasks.map(task => ({
          ...task,
          dueDate: toDateOrNull(task.dueDate),
          createdBy: req.session.userId!,
        }))
      )
      .returning();

    res.status(201).json({ tasks: createdTasks, count: createdTasks.length });
  } catch (error) {
    next(error);
  }
});

router.patch('/:id', requireAuth, async (req, res, next) => {
  try {
    const validatedData = updateTaskSchema.parse({ ...req.body, id: req.params.id });

    const { id, ...updateData } = validatedData;

    const [updatedTask] = await db
      .update(tasks)
      .set({
        ...updateData,
        dueDate: toDateOrNull(updateData.dueDate),
        updatedAt: new Date(),
      })
      .where(and(eq(tasks.id, id), isNull(tasks.deletedAt)))
      .returning();

    if (!updatedTask) {
      return res.status(404).json({ message: 'Task not found' });
    }

    res.json(updatedTask);
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const [deletedTask] = await db
      .update(tasks)
      .set({ deletedAt: new Date() })
      .where(and(eq(tasks.id, req.params.id), isNull(tasks.deletedAt)))
      .returning();

    if (!deletedTask) {
      return res.status(404).json({ message: 'Task not found' });
    }

    res.json({ message: 'Task deleted successfully' });
  } catch (error) {
    next(error);
  }
});



export default router;
