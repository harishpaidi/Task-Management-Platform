import type { Express } from 'express';
import { createServer, type Server } from 'http';
import express from 'express';
import authRoutes from './routes/auth';
import tasksRoutes from './routes/tasks';
import commentsRoutes from './routes/comments';
import filesRoutes from './routes/files';
import analyticsRoutes from './routes/analytics';
import usersRoutes from './routes/users';
import { errorHandler } from './middleware/errorHandler';

export async function registerRoutes(app: Express): Promise<Server> {
  app.use('/uploads', express.static('uploads'));

  app.use('/api/auth', authRoutes);
  app.use('/api/tasks', tasksRoutes);
  app.use('/api/tasks', commentsRoutes); // Mount comments under /api/tasks/:taskId/comments
  app.use('/api', filesRoutes); // Files routes already have /tasks/:taskId/files
  app.use('/api/analytics', analyticsRoutes);
  app.use('/api/users', usersRoutes);

  app.use(errorHandler);

  const httpServer = createServer(app);

  return httpServer;
}
