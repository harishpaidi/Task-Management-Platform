import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, boolean, integer, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Users table
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  name: text("name").notNull(),
  avatar: text("avatar"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Task status and priority enums
export const taskStatusEnum = ["todo", "in_progress", "completed", "blocked"] as const;
export const taskPriorityEnum = ["low", "medium", "high"] as const;

// Tasks table
export const tasks = pgTable("tasks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  description: text("description"),
  status: text("status").notNull().default("todo"),
  priority: text("priority").notNull().default("medium"),
  dueDate: timestamp("due_date"),
  tags: jsonb("tags").$type<string[]>().default([]),
  assignedTo: varchar("assigned_to").references(() => users.id),
  createdBy: varchar("created_by").notNull().references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  deletedAt: timestamp("deleted_at"),
});

// Comments table
export const comments = pgTable("comments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  taskId: varchar("task_id").notNull().references(() => tasks.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull().references(() => users.id),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Files table
export const files = pgTable("files", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  taskId: varchar("task_id").notNull().references(() => tasks.id, { onDelete: "cascade" }),
  fileName: text("file_name").notNull(),
  fileSize: integer("file_size").notNull(),
  fileType: text("file_type").notNull(),
  fileUrl: text("file_url").notNull(),
  uploadedBy: varchar("uploaded_by").notNull().references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// --- Drizzle Relations Definition (FIX FOR REFERENCEDTABLE ERROR) ---

export const usersRelations = relations(users, ({ many }) => ({
  tasksCreated: many(tasks, { relationName: 'created_tasks' }),
  tasksAssigned: many(tasks, { relationName: 'assigned_tasks' }),
  comments: many(comments),
  files: many(files),
}));

export const tasksRelations = relations(tasks, ({ one, many }) => ({
  assignedToUser: one(users, {
    fields: [tasks.assignedTo],
    references: [users.id],
    relationName: 'assigned_tasks',
  }),
  createdByUser: one(users, {
    fields: [tasks.createdBy],
    references: [users.id],
    relationName: 'created_tasks',
  }),
  comments: many(comments),
  files: many(files),
}));

export const commentsRelations = relations(comments, ({ one }) => ({
  task: one(tasks, {
    fields: [comments.taskId],
    references: [tasks.id],
  }),
  user: one(users, {
    fields: [comments.userId],
    references: [users.id],
  }),
}));

export const filesRelations = relations(files, ({ one }) => ({
  task: one(tasks, {
    fields: [files.taskId],
    references: [tasks.id],
  }),
  user: one(users, {
    fields: [files.uploadedBy],
    references: [users.id],
  }),
}));

// --- Zod Schemas ---

// Insert schemas with validation
export const insertUserSchema = createInsertSchema(users, {
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  name: z.string().min(1, "Name is required"),
}).omit({ id: true, createdAt: true });

export const insertTaskSchema = createInsertSchema(tasks, {
  title: z.string().min(1, "Title is required").max(200, "Title too long"),
  description: z.string().optional(),
  status: z.enum(taskStatusEnum),
  priority: z.enum(taskPriorityEnum),
  // Allow empty string for clearing the date, or a full ISO datetime string.
  dueDate: z.string().datetime().optional().or(z.literal("")),
  tags: z.array(z.string()).optional(),
}).omit({ id: true, createdAt: true, updatedAt: true, deletedAt: true, createdBy: true }); // FIX: Added createdBy here

export const insertCommentSchema = createInsertSchema(comments, {
  content: z.string().min(1, "Comment cannot be empty"),
}).omit({ id: true, createdAt: true, updatedAt: true });

export const insertFileSchema = createInsertSchema(files, {
  fileName: z.string().min(1, "File name is required"),
  fileSize: z.number().positive(),
  fileType: z.string().min(1, "File type is required"),
  fileUrl: z.string().url("Invalid file URL"),
}).omit({ id: true, createdAt: true });

// Update schemas
export const updateTaskSchema = insertTaskSchema.partial().extend({
  id: z.string().uuid(),
});

export const updateCommentSchema = z.object({
  id: z.string().uuid(),
  content: z.string().min(1, "Comment cannot be empty"),
});

// Login schema
export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

// Types
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export type InsertTask = z.infer<typeof insertTaskSchema>;
export type Task = typeof tasks.$inferSelect;
export type UpdateTask = z.infer<typeof updateTaskSchema>;

export type InsertComment = z.infer<typeof insertCommentSchema>;
export type Comment = typeof comments.$inferSelect;
export type UpdateComment = z.infer<typeof updateCommentSchema>;

export type InsertFile = z.infer<typeof insertFileSchema>;
export type File = typeof files.$inferSelect;

export type TaskStatus = typeof taskStatusEnum[number];
export type TaskPriority = typeof taskPriorityEnum[number];

// Extended types for API responses
export type TaskWithDetails = Task & {
  assignedToUser?: User | null;
  createdByUser: User;
  commentsCount: number;
  filesCount: number;
};

export type CommentWithUser = Comment & {
  user: User;
};

export type FileWithUser = File & {
  user: User;
};
