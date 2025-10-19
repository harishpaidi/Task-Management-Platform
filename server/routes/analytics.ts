import { Router } from 'express';
import { db } from '../db';
import { tasks, users } from '@shared/schema';
import { eq, and, isNull, gte, sql, count } from 'drizzle-orm';
import { requireAuth } from '../middleware/auth';

const router = Router();

/**
 * Helper function to safely convert a Date value into an ISO date string.
 * This prevents the 'value.toISOString is not a function' error when the value is null/undefined.
 * @param dateValue The value potentially holding a Date object.
 * @returns An ISO 8601 string or an empty string if invalid/null.
 */
const safeToISOString = (dateValue: unknown): string => {
  // Check if the value is a valid Date object before calling toISOString
  if (dateValue instanceof Date && !isNaN(dateValue.getTime())) {
    return dateValue.toISOString();
  }
  // This handles null, undefined, and non-Date objects safely.
  return '';
}

router.get('/overview', requireAuth, async (req, res, next) => {
  try {
    const [stats] = await db
      .select({
        total: count(),
        todo: sql<number>`COUNT(*) FILTER (WHERE ${tasks.status} = 'todo')`,
        inProgress: sql<number>`COUNT(*) FILTER (WHERE ${tasks.status} = 'in_progress')`,
        completed: sql<number>`COUNT(*) FILTER (WHERE ${tasks.status} = 'completed')`,
        blocked: sql<number>`COUNT(*) FILTER (WHERE ${tasks.status} = 'blocked')`,
        highPriority: sql<number>`COUNT(*) FILTER (WHERE ${tasks.priority} = 'high')`,
        dueSoon: sql<number>`COUNT(*) FILTER (WHERE ${tasks.dueDate} IS NOT NULL AND ${tasks.dueDate} <= NOW() + INTERVAL '7 days' AND ${tasks.dueDate} >= NOW())`,
      })
      .from(tasks)
      .where(isNull(tasks.deletedAt));

    res.json(stats);
  } catch (error) {
    next(error);
  }
});

router.get('/detailed', requireAuth, async (req, res, next) => {
  try {
    const statusDistribution = await db
      .select({
        name: tasks.status,
        value: count(),
      })
      .from(tasks)
      .where(isNull(tasks.deletedAt))
      .groupBy(tasks.status);

    const priorityDistribution = await db
      .select({
        name: tasks.priority,
        value: count(),
      })
      .from(tasks)
      .where(isNull(tasks.deletedAt))
      .groupBy(tasks.priority);

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const completionTrend = await db
      .select({
        date: sql<string>`DATE(${tasks.updatedAt})`,
        completed: sql<number>`COUNT(*) FILTER (WHERE ${tasks.status} = 'completed')`,
      })
      .from(tasks)
      .where(and(
        isNull(tasks.deletedAt),
        gte(tasks.updatedAt, thirtyDaysAgo)
      ))
      .groupBy(sql`DATE(${tasks.updatedAt})`)
      .orderBy(sql`DATE(${tasks.updatedAt})`);

    const userPerformance = await db
      .select({
        userName: users.name,
        tasksCompleted: sql<number>`COUNT(*)`,
      })
      .from(tasks)
      .innerJoin(users, eq(tasks.createdBy, users.id))
      .where(and(
        isNull(tasks.deletedAt),
        eq(tasks.status, 'completed')
      ))
      .groupBy(users.name)
      .orderBy(sql`COUNT(*) DESC`)
      .limit(10);

    res.json({
      statusDistribution,
      priorityDistribution,
      completionTrend,
      userPerformance,
    });
  } catch (error) {
    next(error);
  }
});

router.get('/export', requireAuth, async (req, res, next) => {
  try {
    const allTasks = await db.query.tasks.findMany({
      where: isNull(tasks.deletedAt),
      with: {
        assignedToUser: true,
        createdByUser: true,
      },
      orderBy: (tasks, { desc }) => [desc(tasks.createdAt)],
    });

    const csv = [
      ['ID', 'Title', 'Description', 'Status', 'Priority', 'Due Date', 'Assigned To', 'Created By', 'Created At', 'Updated At'],
      ...allTasks.map(task => [
        task.id,
        task.title,
        task.description || '',
        task.status,
        task.priority,
        // FIX: Use safeToISOString for nullable dueDate field
        safeToISOString(task.dueDate),
        task.assignedToUser?.name || 'Unassigned',
        task.createdByUser.name,
        // FIX: Use safeToISOString for createdAt
        safeToISOString(task.createdAt),
        // FIX: Use safeToISOString for updatedAt
        safeToISOString(task.updatedAt),
      ]),
    ]
      // Standard CSV formatting and quoting
      .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const currentDate = new Date();
    res.setHeader('Content-Type', 'text/csv');
    // FIX: Use safeToISOString for current date in filename
    res.setHeader('Content-Disposition', `attachment; filename=tasks-export-${safeToISOString(currentDate).split('T')[0]}.csv`);
    res.send(csv);
  } catch (error) {
    next(error);
  }
});

export default router;
