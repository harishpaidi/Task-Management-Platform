var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// server/index.ts
import express3 from "express";

// server/routes.ts
import { createServer } from "http";
import express from "express";

// server/routes/auth.ts
import { Router } from "express";

// server/supabase.ts
import { createClient } from "@supabase/supabase-js";
if (!process.env.SUPABASE_URL || !process.env.SUPABASE_ANON_KEY) {
  throw new Error("SUPABASE_URL and SUPABASE_ANON_KEY must be set");
}
var supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

// server/db.ts
import { drizzle } from "drizzle-orm/neon-serverless";
import { Pool } from "@neondatabase/serverless";

// shared/schema.ts
var schema_exports = {};
__export(schema_exports, {
  comments: () => comments,
  commentsRelations: () => commentsRelations,
  files: () => files,
  filesRelations: () => filesRelations,
  insertCommentSchema: () => insertCommentSchema,
  insertFileSchema: () => insertFileSchema,
  insertTaskSchema: () => insertTaskSchema,
  insertUserSchema: () => insertUserSchema,
  loginSchema: () => loginSchema,
  taskPriorityEnum: () => taskPriorityEnum,
  taskStatusEnum: () => taskStatusEnum,
  tasks: () => tasks,
  tasksRelations: () => tasksRelations,
  updateCommentSchema: () => updateCommentSchema,
  updateTaskSchema: () => updateTaskSchema,
  users: () => users,
  usersRelations: () => usersRelations
});
import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
var users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  name: text("name").notNull(),
  avatar: text("avatar"),
  createdAt: timestamp("created_at").defaultNow().notNull()
});
var taskStatusEnum = ["todo", "in_progress", "completed", "blocked"];
var taskPriorityEnum = ["low", "medium", "high"];
var tasks = pgTable("tasks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  description: text("description"),
  status: text("status").notNull().default("todo"),
  priority: text("priority").notNull().default("medium"),
  dueDate: timestamp("due_date"),
  tags: jsonb("tags").$type().default([]),
  assignedTo: varchar("assigned_to").references(() => users.id),
  createdBy: varchar("created_by").notNull().references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  deletedAt: timestamp("deleted_at")
});
var comments = pgTable("comments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  taskId: varchar("task_id").notNull().references(() => tasks.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull().references(() => users.id),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
});
var files = pgTable("files", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  taskId: varchar("task_id").notNull().references(() => tasks.id, { onDelete: "cascade" }),
  fileName: text("file_name").notNull(),
  fileSize: integer("file_size").notNull(),
  fileType: text("file_type").notNull(),
  fileUrl: text("file_url").notNull(),
  uploadedBy: varchar("uploaded_by").notNull().references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull()
});
var usersRelations = relations(users, ({ many }) => ({
  tasksCreated: many(tasks, { relationName: "created_tasks" }),
  tasksAssigned: many(tasks, { relationName: "assigned_tasks" }),
  comments: many(comments),
  files: many(files)
}));
var tasksRelations = relations(tasks, ({ one, many }) => ({
  assignedToUser: one(users, {
    fields: [tasks.assignedTo],
    references: [users.id],
    relationName: "assigned_tasks"
  }),
  createdByUser: one(users, {
    fields: [tasks.createdBy],
    references: [users.id],
    relationName: "created_tasks"
  }),
  comments: many(comments),
  files: many(files)
}));
var commentsRelations = relations(comments, ({ one }) => ({
  task: one(tasks, {
    fields: [comments.taskId],
    references: [tasks.id]
  }),
  user: one(users, {
    fields: [comments.userId],
    references: [users.id]
  })
}));
var filesRelations = relations(files, ({ one }) => ({
  task: one(tasks, {
    fields: [files.taskId],
    references: [tasks.id]
  }),
  user: one(users, {
    fields: [files.uploadedBy],
    references: [users.id]
  })
}));
var insertUserSchema = createInsertSchema(users, {
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  name: z.string().min(1, "Name is required")
}).omit({ id: true, createdAt: true });
var insertTaskSchema = createInsertSchema(tasks, {
  title: z.string().min(1, "Title is required").max(200, "Title too long"),
  description: z.string().optional(),
  status: z.enum(taskStatusEnum),
  priority: z.enum(taskPriorityEnum),
  // Allow empty string for clearing the date, or a full ISO datetime string.
  dueDate: z.string().datetime().optional().or(z.literal("")),
  tags: z.array(z.string()).optional()
}).omit({ id: true, createdAt: true, updatedAt: true, deletedAt: true, createdBy: true });
var insertCommentSchema = createInsertSchema(comments, {
  content: z.string().min(1, "Comment cannot be empty")
}).omit({ id: true, createdAt: true, updatedAt: true });
var insertFileSchema = createInsertSchema(files, {
  fileName: z.string().min(1, "File name is required"),
  fileSize: z.number().positive(),
  fileType: z.string().min(1, "File type is required"),
  fileUrl: z.string().url("Invalid file URL")
}).omit({ id: true, createdAt: true });
var updateTaskSchema = insertTaskSchema.partial().extend({
  id: z.string().uuid()
});
var updateCommentSchema = z.object({
  id: z.string().uuid(),
  content: z.string().min(1, "Comment cannot be empty")
});
var loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required")
});

// server/db.ts
if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL must be set. Did you forget to provision a database?");
}
var pool = new Pool({ connectionString: process.env.DATABASE_URL });
var db = drizzle(pool, { schema: schema_exports });

// server/routes/auth.ts
import { eq } from "drizzle-orm";

// server/middleware/auth.ts
function requireAuth(req, res, next) {
  if (!req.session?.userId) {
    return res.status(401).json({ message: "Authentication required" });
  }
  next();
}

// server/routes/auth.ts
var router = Router();
router.post("/register", async (req, res, next) => {
  try {
    const validatedData = insertUserSchema.parse(req.body);
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: validatedData.email,
      password: validatedData.password
    });
    if (authError) {
      return res.status(400).json({ message: authError.message });
    }
    if (!authData.user) {
      return res.status(400).json({ message: "Failed to create user" });
    }
    const [user] = await db.insert(users).values({
      id: authData.user.id,
      email: validatedData.email,
      name: validatedData.name,
      password: ""
      // Not needed with Supabase auth
    }).returning();
    req.session.userId = user.id;
    req.session.supabaseAccessToken = authData.session?.access_token;
    const { password, ...userWithoutPassword } = user;
    res.status(201).json({
      user: userWithoutPassword,
      session: authData.session
    });
  } catch (error) {
    next(error);
  }
});
router.post("/login", async (req, res, next) => {
  try {
    const validatedData = loginSchema.parse(req.body);
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: validatedData.email,
      password: validatedData.password
    });
    if (authError) {
      return res.status(401).json({ message: authError.message });
    }
    if (!authData.user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }
    let user = await db.query.users.findFirst({
      where: eq(users.id, authData.user.id)
    });
    if (!user) {
      const [newUser] = await db.insert(users).values({
        id: authData.user.id,
        email: authData.user.email,
        name: authData.user.email.split("@")[0],
        password: ""
      }).returning();
      user = newUser;
    }
    req.session.userId = user.id;
    req.session.supabaseAccessToken = authData.session?.access_token;
    const { password, ...userWithoutPassword } = user;
    res.json({
      user: userWithoutPassword,
      session: authData.session
    });
  } catch (error) {
    next(error);
  }
});
router.post("/logout", async (req, res, next) => {
  try {
    if (req.session.supabaseAccessToken) {
      await supabase.auth.signOut();
    }
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ message: "Logout failed" });
      }
      res.clearCookie("connect.sid");
      res.json({ message: "Logged out successfully" });
    });
  } catch (error) {
    next(error);
  }
});
router.get("/me", requireAuth, async (req, res, next) => {
  try {
    const user = await db.query.users.findFirst({
      where: eq(users.id, req.session.userId)
    });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    const { password, ...userWithoutPassword } = user;
    res.json(userWithoutPassword);
  } catch (error) {
    next(error);
  }
});
var auth_default = router;

// server/routes/tasks.ts
import { Router as Router2 } from "express";
import { eq as eq2, and, isNull, or, ilike, desc, asc, sql as sql2, count } from "drizzle-orm";
var router2 = Router2();
var toDateOrNull = (value) => {
  if (value === void 0) {
    return void 0;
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
router2.get("/", requireAuth, async (req, res, next) => {
  try {
    const {
      page = "1",
      limit = "20",
      search,
      status,
      priority,
      sortBy = "createdAt"
    } = req.query;
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const offset = (pageNum - 1) * limitNum;
    let conditions = [isNull(tasks.deletedAt)];
    if (search) {
      conditions.push(
        or(
          ilike(tasks.title, `%${search}%`),
          ilike(tasks.description, `%${search}%`)
        )
      );
    }
    if (status && status !== "all") {
      conditions.push(eq2(tasks.status, status));
    }
    if (priority && priority !== "all") {
      conditions.push(eq2(tasks.priority, priority));
    }
    const where = and(...conditions);
    let orderBy;
    const sortField = sortBy.replace("-", "");
    const isDesc = sortBy.startsWith("-");
    switch (sortField) {
      case "title":
        orderBy = isDesc ? desc(tasks.title) : asc(tasks.title);
        break;
      case "dueDate":
        orderBy = isDesc ? desc(tasks.dueDate) : asc(tasks.dueDate);
        break;
      case "priority":
        orderBy = isDesc ? desc(tasks.priority) : asc(tasks.priority);
        break;
      default:
        orderBy = isDesc ? desc(tasks.createdAt) : asc(tasks.createdAt);
    }
    const [totalResult] = await db.select({ count: count() }).from(tasks).where(where);
    const tasksList = await db.select({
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
        id: sql2`${users.id}`.as("created_by_user_id"),
        name: sql2`${users.name}`.as("created_by_user_name"),
        email: sql2`${users.email}`.as("created_by_user_email")
      },
      commentsCount: sql2`(SELECT COUNT(*) FROM ${comments} WHERE ${comments.taskId} = ${tasks.id})`,
      filesCount: sql2`(SELECT COUNT(*) FROM ${files} WHERE ${files.taskId} = ${tasks.id})`
    }).from(tasks).leftJoin(users, eq2(tasks.assignedTo, users.id)).where(where).orderBy(orderBy).limit(limitNum).offset(offset);
    res.json({
      tasks: tasksList.map((task) => ({
        ...task,
        createdByUser: {
          id: task.createdByUser.id,
          name: task.createdByUser.name,
          email: task.createdByUser.email
        }
      })),
      total: totalResult.count,
      page: pageNum,
      limit: limitNum
    });
  } catch (error) {
    next(error);
  }
});
router2.get("/recent", requireAuth, async (req, res, next) => {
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
        dueDate: true
      }
    });
    res.json(recentTasks);
  } catch (error) {
    next(error);
  }
});
router2.get("/:id", requireAuth, async (req, res, next) => {
  try {
    const task = await db.query.tasks.findFirst({
      where: and(eq2(tasks.id, req.params.id), isNull(tasks.deletedAt)),
      with: {
        assignedToUser: true,
        createdByUser: true
      }
    });
    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }
    const [commentsCountResult] = await db.select({ count: count() }).from(comments).where(eq2(comments.taskId, task.id));
    const [filesCountResult] = await db.select({ count: count() }).from(files).where(eq2(files.taskId, task.id));
    res.json({
      ...task,
      commentsCount: commentsCountResult.count,
      filesCount: filesCountResult.count
    });
  } catch (error) {
    next(error);
  }
});
router2.post("/", requireAuth, async (req, res, next) => {
  try {
    const validatedData = insertTaskSchema.parse(req.body);
    const [task] = await db.insert(tasks).values({
      ...validatedData,
      dueDate: toDateOrNull(validatedData.dueDate),
      createdBy: req.session.userId
    }).returning();
    res.status(201).json(task);
  } catch (error) {
    next(error);
  }
});
router2.post("/bulk", requireAuth, async (req, res, next) => {
  try {
    const { tasks: tasksData } = req.body;
    if (!Array.isArray(tasksData) || tasksData.length === 0) {
      return res.status(400).json({ message: "Tasks array is required" });
    }
    const validatedTasks = tasksData.map(
      (taskData) => insertTaskSchema.parse(taskData)
    );
    const createdTasks = await db.insert(tasks).values(
      validatedTasks.map((task) => ({
        ...task,
        dueDate: toDateOrNull(task.dueDate),
        createdBy: req.session.userId
      }))
    ).returning();
    res.status(201).json({ tasks: createdTasks, count: createdTasks.length });
  } catch (error) {
    next(error);
  }
});
router2.patch("/:id", requireAuth, async (req, res, next) => {
  try {
    const validatedData = updateTaskSchema.parse({ ...req.body, id: req.params.id });
    const { id, ...updateData } = validatedData;
    const [updatedTask] = await db.update(tasks).set({
      ...updateData,
      dueDate: toDateOrNull(updateData.dueDate),
      updatedAt: /* @__PURE__ */ new Date()
    }).where(and(eq2(tasks.id, id), isNull(tasks.deletedAt))).returning();
    if (!updatedTask) {
      return res.status(404).json({ message: "Task not found" });
    }
    res.json(updatedTask);
  } catch (error) {
    next(error);
  }
});
router2.delete("/:id", requireAuth, async (req, res, next) => {
  try {
    const [deletedTask] = await db.update(tasks).set({ deletedAt: /* @__PURE__ */ new Date() }).where(and(eq2(tasks.id, req.params.id), isNull(tasks.deletedAt))).returning();
    if (!deletedTask) {
      return res.status(404).json({ message: "Task not found" });
    }
    res.json({ message: "Task deleted successfully" });
  } catch (error) {
    next(error);
  }
});
var tasks_default = router2;

// server/routes/comments.ts
import { Router as Router3 } from "express";
import { eq as eq3, and as and2, isNull as isNull2 } from "drizzle-orm";
var router3 = Router3();
router3.get("/:taskId/comments", requireAuth, async (req, res, next) => {
  try {
    const taskExists = await db.query.tasks.findFirst({
      where: and2(eq3(tasks.id, req.params.taskId), isNull2(tasks.deletedAt))
    });
    if (!taskExists) {
      return res.status(404).json({ message: "Task not found" });
    }
    const taskComments = await db.query.comments.findMany({
      where: eq3(comments.taskId, req.params.taskId),
      with: {
        // Must use the user relation to fetch user details for display
        user: {
          columns: {
            id: true,
            name: true,
            email: true,
            avatar: true
          }
        }
      },
      orderBy: (comments2, { asc: asc2 }) => [asc2(comments2.createdAt)]
    });
    res.json(taskComments);
  } catch (error) {
    next(error);
  }
});
router3.post("/", requireAuth, async (req, res, next) => {
  try {
    const validatedData = insertCommentSchema.parse(req.body);
    const now = /* @__PURE__ */ new Date();
    const taskExists = await db.query.tasks.findFirst({
      where: and2(eq3(tasks.id, validatedData.taskId), isNull2(tasks.deletedAt))
    });
    if (!taskExists) {
      return res.status(404).json({ message: "Task not found" });
    }
    const [insertedComment] = await db.insert(comments).values({
      ...validatedData,
      userId: req.session.userId,
      createdAt: now,
      // Explicit date initialization for robustness
      updatedAt: now
      // Explicit date initialization for robustness
    }).returning();
    const insertedCommentWithUser = await db.query.comments.findFirst({
      where: eq3(comments.id, insertedComment.id),
      with: {
        user: {
          columns: { id: true, name: true, email: true, avatar: true }
        }
      }
    });
    res.status(201).json(insertedCommentWithUser);
  } catch (error) {
    next(error);
  }
});
router3.patch("/:id", requireAuth, async (req, res, next) => {
  try {
    const validatedData = updateCommentSchema.parse({ ...req.body, id: req.params.id });
    const now = /* @__PURE__ */ new Date();
    const { id, content } = validatedData;
    const [updatedComment] = await db.update(comments).set({
      content,
      updatedAt: now
    }).where(and2(
      eq3(comments.id, id),
      eq3(comments.userId, req.session.userId)
    )).returning();
    if (!updatedComment) {
      return res.status(404).json({ message: "Comment not found or unauthorized" });
    }
    res.json(updatedComment);
  } catch (error) {
    next(error);
  }
});
router3.delete("/:id", requireAuth, async (req, res, next) => {
  try {
    const [deletedComment] = await db.delete(comments).where(and2(
      eq3(comments.id, req.params.id),
      eq3(comments.userId, req.session.userId)
    )).returning();
    if (!deletedComment) {
      return res.status(404).json({ message: "Comment not found or unauthorized" });
    }
    res.json({ message: "Comment deleted successfully" });
  } catch (error) {
    next(error);
  }
});
var comments_default = router3;

// server/routes/files.ts
import { Router as Router4 } from "express";
import multer from "multer";
import { eq as eq4, and as and3, isNull as isNull3 } from "drizzle-orm";
var router4 = Router4();
var upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024
    // 10MB
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|pdf|doc|docx|xls|xlsx|txt|zip/;
    const ext = file.originalname.split(".").pop()?.toLowerCase();
    const mimetype = file.mimetype;
    if (ext && allowedTypes.test(ext)) {
      cb(null, true);
    } else {
      cb(new Error("Invalid file type. Allowed: jpeg, jpg, png, pdf, doc, docx, xls, xlsx, txt, zip"));
    }
  }
});
router4.get("/tasks/:taskId/files", requireAuth, async (req, res, next) => {
  try {
    const taskExists = await db.query.tasks.findFirst({
      where: and3(eq4(tasks.id, req.params.taskId), isNull3(tasks.deletedAt))
    });
    if (!taskExists) {
      return res.status(404).json({ message: "Task not found" });
    }
    const taskFiles = await db.query.files.findMany({
      where: eq4(files.taskId, req.params.taskId),
      with: {
        // Use the user relation defined in shared/schema.ts
        user: {
          columns: {
            id: true,
            name: true,
            email: true
          }
        }
      },
      orderBy: (files2, { desc: desc2 }) => [desc2(files2.createdAt)]
    });
    res.json(taskFiles);
  } catch (error) {
    next(error);
  }
});
router4.post("/tasks/:taskId/files", requireAuth, upload.array("files", 10), async (req, res, next) => {
  try {
    const taskExists = await db.query.tasks.findFirst({
      where: and3(eq4(tasks.id, req.params.taskId), isNull3(tasks.deletedAt))
    });
    if (!taskExists) {
      return res.status(404).json({ message: "Task not found" });
    }
    const uploadedFiles = req.files;
    if (!uploadedFiles || uploadedFiles.length === 0) {
      return res.status(400).json({ message: "No files uploaded" });
    }
    const fileRecords = await Promise.all(
      uploadedFiles.map(async (file) => {
        const timestamp2 = Date.now();
        const randomString = Math.random().toString(36).substring(7);
        const extension = file.originalname.split(".").pop();
        const filename = `${req.params.taskId}/${timestamp2}-${randomString}.${extension}`;
        const { data: uploadData, error: uploadError } = await supabase.storage.from("task-files").upload(filename, file.buffer, {
          contentType: file.mimetype,
          cacheControl: "3600"
        });
        if (uploadError) {
          console.error("Supabase upload error:", uploadError);
          throw new Error(`Failed to upload ${file.originalname}: ${uploadError.message}`);
        }
        const { data: urlData } = supabase.storage.from("task-files").getPublicUrl(filename);
        const [fileRecord] = await db.insert(files).values({
          taskId: req.params.taskId,
          fileName: file.originalname,
          fileSize: file.size,
          fileType: file.mimetype,
          fileUrl: urlData.publicUrl,
          uploadedBy: req.session.userId,
          createdAt: /* @__PURE__ */ new Date()
        }).returning();
        return fileRecord;
      })
    );
    res.status(201).json(fileRecords);
  } catch (error) {
    next(error);
  }
});
router4.get("/files/:id", requireAuth, async (req, res, next) => {
  try {
    const file = await db.query.files.findFirst({
      where: eq4(files.id, req.params.id)
    });
    if (!file) {
      return res.status(404).json({ message: "File not found" });
    }
    res.redirect(file.fileUrl);
  } catch (error) {
    next(error);
  }
});
router4.delete("/files/:id", requireAuth, async (req, res, next) => {
  try {
    const file = await db.query.files.findFirst({
      where: eq4(files.id, req.params.id)
    });
    if (!file) {
      return res.status(404).json({ message: "File not found" });
    }
    const url = new URL(file.fileUrl);
    const pathParts = url.pathname.split("/");
    const bucketIndex = pathParts.findIndex((p) => p === "task-files");
    if (bucketIndex === -1 || pathParts.length < bucketIndex + 3) {
      throw new Error("Invalid Supabase file URL structure.");
    }
    const filename = pathParts.slice(bucketIndex + 1).join("/");
    const { error: deleteError } = await supabase.storage.from("task-files").remove([filename]);
    if (deleteError) {
      console.error("Supabase delete error:", deleteError);
    }
    await db.delete(files).where(eq4(files.id, req.params.id));
    res.json({ message: "File deleted successfully" });
  } catch (error) {
    next(error);
  }
});
var files_default = router4;

// server/routes/analytics.ts
import { Router as Router5 } from "express";
import { eq as eq5, and as and4, isNull as isNull4, gte, sql as sql3, count as count2 } from "drizzle-orm";
var router5 = Router5();
var safeToISOString = (dateValue) => {
  if (dateValue instanceof Date && !isNaN(dateValue.getTime())) {
    return dateValue.toISOString();
  }
  return "";
};
router5.get("/overview", requireAuth, async (req, res, next) => {
  try {
    const [stats] = await db.select({
      total: count2(),
      todo: sql3`COUNT(*) FILTER (WHERE ${tasks.status} = 'todo')`,
      inProgress: sql3`COUNT(*) FILTER (WHERE ${tasks.status} = 'in_progress')`,
      completed: sql3`COUNT(*) FILTER (WHERE ${tasks.status} = 'completed')`,
      blocked: sql3`COUNT(*) FILTER (WHERE ${tasks.status} = 'blocked')`,
      highPriority: sql3`COUNT(*) FILTER (WHERE ${tasks.priority} = 'high')`,
      dueSoon: sql3`COUNT(*) FILTER (WHERE ${tasks.dueDate} IS NOT NULL AND ${tasks.dueDate} <= NOW() + INTERVAL '7 days' AND ${tasks.dueDate} >= NOW())`
    }).from(tasks).where(isNull4(tasks.deletedAt));
    res.json(stats);
  } catch (error) {
    next(error);
  }
});
router5.get("/detailed", requireAuth, async (req, res, next) => {
  try {
    const statusDistribution = await db.select({
      name: tasks.status,
      value: count2()
    }).from(tasks).where(isNull4(tasks.deletedAt)).groupBy(tasks.status);
    const priorityDistribution = await db.select({
      name: tasks.priority,
      value: count2()
    }).from(tasks).where(isNull4(tasks.deletedAt)).groupBy(tasks.priority);
    const thirtyDaysAgo = /* @__PURE__ */ new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const completionTrend = await db.select({
      date: sql3`DATE(${tasks.updatedAt})`,
      completed: sql3`COUNT(*) FILTER (WHERE ${tasks.status} = 'completed')`
    }).from(tasks).where(and4(
      isNull4(tasks.deletedAt),
      gte(tasks.updatedAt, thirtyDaysAgo)
    )).groupBy(sql3`DATE(${tasks.updatedAt})`).orderBy(sql3`DATE(${tasks.updatedAt})`);
    const userPerformance = await db.select({
      userName: users.name,
      tasksCompleted: sql3`COUNT(*)`
    }).from(tasks).innerJoin(users, eq5(tasks.createdBy, users.id)).where(and4(
      isNull4(tasks.deletedAt),
      eq5(tasks.status, "completed")
    )).groupBy(users.name).orderBy(sql3`COUNT(*) DESC`).limit(10);
    res.json({
      statusDistribution,
      priorityDistribution,
      completionTrend,
      userPerformance
    });
  } catch (error) {
    next(error);
  }
});
router5.get("/export", requireAuth, async (req, res, next) => {
  try {
    const allTasks = await db.query.tasks.findMany({
      where: isNull4(tasks.deletedAt),
      with: {
        assignedToUser: true,
        createdByUser: true
      },
      orderBy: (tasks2, { desc: desc2 }) => [desc2(tasks2.createdAt)]
    });
    const csv = [
      ["ID", "Title", "Description", "Status", "Priority", "Due Date", "Assigned To", "Created By", "Created At", "Updated At"],
      ...allTasks.map((task) => [
        task.id,
        task.title,
        task.description || "",
        task.status,
        task.priority,
        // FIX: Use safeToISOString for nullable dueDate field
        safeToISOString(task.dueDate),
        task.assignedToUser?.name || "Unassigned",
        task.createdByUser.name,
        // FIX: Use safeToISOString for createdAt
        safeToISOString(task.createdAt),
        // FIX: Use safeToISOString for updatedAt
        safeToISOString(task.updatedAt)
      ])
    ].map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n");
    const currentDate = /* @__PURE__ */ new Date();
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", `attachment; filename=tasks-export-${safeToISOString(currentDate).split("T")[0]}.csv`);
    res.send(csv);
  } catch (error) {
    next(error);
  }
});
var analytics_default = router5;

// server/routes/users.ts
import { Router as Router6 } from "express";
var router6 = Router6();
router6.get("/", requireAuth, async (req, res, next) => {
  try {
    const allUsers = await db.query.users.findMany({
      columns: {
        id: true,
        name: true,
        email: true,
        avatar: true,
        createdAt: true
      },
      orderBy: (users2, { asc: asc2 }) => [asc2(users2.name)]
    });
    res.json(allUsers);
  } catch (error) {
    next(error);
  }
});
var users_default = router6;

// server/middleware/errorHandler.ts
import { ZodError } from "zod";
function errorHandler(err, req, res, next) {
  console.error("Error:", err);
  if (err instanceof ZodError) {
    return res.status(400).json({
      message: "Validation error",
      errors: err.errors
    });
  }
  if (err.message.includes("duplicate key")) {
    return res.status(409).json({
      message: "Resource already exists"
    });
  }
  res.status(500).json({
    message: "Internal server error",
    error: process.env.NODE_ENV === "development" ? err.message : void 0
  });
}

// server/routes.ts
async function registerRoutes(app2) {
  app2.use("/uploads", express.static("uploads"));
  app2.use("/api/auth", auth_default);
  app2.use("/api/tasks", tasks_default);
  app2.use("/api/tasks", comments_default);
  app2.use("/api", files_default);
  app2.use("/api/analytics", analytics_default);
  app2.use("/api/users", users_default);
  app2.use(errorHandler);
  const httpServer = createServer(app2);
  return httpServer;
}

// server/vite.ts
import express2 from "express";
import fs from "fs";
import path2 from "path";
import { createServer as createViteServer, createLogger } from "vite";

// vite.config.ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import runtimeErrorOverlay from "@replit/vite-plugin-runtime-error-modal";
var vite_config_default = defineConfig({
  plugins: [
    react(),
    runtimeErrorOverlay(),
    ...process.env.NODE_ENV !== "production" && process.env.REPL_ID !== void 0 ? [
      await import("@replit/vite-plugin-cartographer").then(
        (m) => m.cartographer()
      ),
      await import("@replit/vite-plugin-dev-banner").then(
        (m) => m.devBanner()
      )
    ] : []
  ],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "client", "src"),
      "@shared": path.resolve(import.meta.dirname, "shared"),
      "@assets": path.resolve(import.meta.dirname, "attached_assets")
    }
  },
  root: path.resolve(import.meta.dirname, "client"),
  build: {
    outDir: path.resolve(import.meta.dirname, "dist/public"),
    emptyOutDir: true
  },
  server: {
    fs: {
      strict: true,
      deny: ["**/.*"]
    }
  }
});

// server/vite.ts
import { nanoid } from "nanoid";
var viteLogger = createLogger();
function log(message, source = "express") {
  const formattedTime = (/* @__PURE__ */ new Date()).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true
  });
  console.log(`${formattedTime} [${source}] ${message}`);
}
async function setupVite(app2, server) {
  const serverOptions = {
    middlewareMode: true,
    hmr: { server },
    allowedHosts: true
  };
  const vite = await createViteServer({
    ...vite_config_default,
    configFile: false,
    customLogger: {
      ...viteLogger,
      error: (msg, options) => {
        viteLogger.error(msg, options);
        process.exit(1);
      }
    },
    server: serverOptions,
    appType: "custom"
  });
  app2.use(vite.middlewares);
  app2.use("*", async (req, res, next) => {
    const url = req.originalUrl;
    try {
      const clientTemplate = path2.resolve(
        import.meta.dirname,
        "..",
        "client",
        "index.html"
      );
      let template = await fs.promises.readFile(clientTemplate, "utf-8");
      template = template.replace(
        `src="/src/main.tsx"`,
        `src="/src/main.tsx?v=${nanoid()}"`
      );
      const page = await vite.transformIndexHtml(url, template);
      res.status(200).set({ "Content-Type": "text/html" }).end(page);
    } catch (e) {
      vite.ssrFixStacktrace(e);
      next(e);
    }
  });
}
function serveStatic(app2) {
  const distPath = path2.resolve(import.meta.dirname, "public");
  if (!fs.existsSync(distPath)) {
    throw new Error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`
    );
  }
  app2.use(express2.static(distPath));
  app2.use("*", (_req, res) => {
    res.sendFile(path2.resolve(distPath, "index.html"));
  });
}

// server/index.ts
import session from "express-session";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import MemoryStore from "memorystore";
var SessionStore = MemoryStore(session);
var app = express3();
app.use(helmet({
  contentSecurityPolicy: false
}));
app.use(express3.json());
app.use(express3.urlencoded({ extended: false }));
app.use(
  session({
    secret: process.env.SESSION_SECRET || "taskflow-secret-key-change-in-production",
    resave: false,
    saveUninitialized: false,
    store: new SessionStore({
      checkPeriod: 864e5
    }),
    cookie: {
      maxAge: 7 * 24 * 60 * 60 * 1e3,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax"
    }
  })
);
var limiter = rateLimit({
  windowMs: 15 * 60 * 1e3,
  max: 100,
  message: "Too many requests from this IP, please try again later."
});
app.use("/api", limiter);
app.use((req, res, next) => {
  const start = Date.now();
  const path3 = req.path;
  let capturedJsonResponse = void 0;
  const originalResJson = res.json;
  res.json = function(bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };
  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path3.startsWith("/api")) {
      let logLine = `${req.method} ${path3} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }
      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "\u2026";
      }
      log(logLine);
    }
  });
  next();
});
(async () => {
  const server = await registerRoutes(app);
  app.use((err, _req, res, _next) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";
    res.status(status).json({ message });
    throw err;
  });
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }
  const port = parseInt(process.env.PORT || "5000", 10);
  server.listen({
    port
  }, () => {
    log(`serving on port ${port}`);
  });
})();
