import { Router } from 'express';
import multer from 'multer';
import { supabase } from '../supabase';
import { db } from '../db';
import { files, tasks } from '@shared/schema';
import { eq, and, isNull } from 'drizzle-orm';
import { requireAuth } from '../middleware/auth';

const router = Router();

// Configure multer for memory storage (we'll upload to Supabase)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  },
  fileFilter: (req, file, cb) => {
    // Allowed file types based on project requirements (common documents and images)
    const allowedTypes = /jpeg|jpg|png|pdf|doc|docx|xls|xlsx|txt|zip/;
    const ext = file.originalname.split('.').pop()?.toLowerCase();
    const mimetype = file.mimetype;

    if (ext && allowedTypes.test(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Allowed: jpeg, jpg, png, pdf, doc, docx, xls, xlsx, txt, zip'));
    }
  },
});

/**
 * GET /tasks/:taskId/files
 * Retrieves all file metadata associated with a specific task.
 */
router.get('/tasks/:taskId/files', requireAuth, async (req, res, next) => {
  try {
    const taskExists = await db.query.tasks.findFirst({
      where: and(eq(tasks.id, req.params.taskId), isNull(tasks.deletedAt)),
    });

    if (!taskExists) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const taskFiles = await db.query.files.findMany({
      where: eq(files.taskId, req.params.taskId),
      with: {
        // Use the user relation defined in shared/schema.ts
        user: {
          columns: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: (files, { desc }) => [desc(files.createdAt)],
    });

    res.json(taskFiles);
  } catch (error) {
    next(error);
  }
});

/**
 * POST /tasks/:taskId/files
 * Handles file upload, stores the file in Supabase Storage, and saves metadata to the database.
 */
router.post('/tasks/:taskId/files', requireAuth, upload.array('files', 10), async (req, res, next) => {
  try {
    const taskExists = await db.query.tasks.findFirst({
      where: and(eq(tasks.id, req.params.taskId), isNull(tasks.deletedAt)),
    });

    if (!taskExists) {
      return res.status(404).json({ message: 'Task not found' });
    }

    // Multer stores files in req.files
    const uploadedFiles = req.files as Express.Multer.File[];

    if (!uploadedFiles || uploadedFiles.length === 0) {
      return res.status(400).json({ message: 'No files uploaded' });
    }

    const fileRecords = await Promise.all(
      uploadedFiles.map(async (file) => {
        // Generate unique filename structure: taskId/timestamp-random.ext
        const timestamp = Date.now();
        const randomString = Math.random().toString(36).substring(7);
        const extension = file.originalname.split('.').pop();
        const filename = `${req.params.taskId}/${timestamp}-${randomString}.${extension}`;

        // Upload to Supabase Storage
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('task-files') // Assumes a bucket named 'task-files' is configured
          .upload(filename, file.buffer, {
            contentType: file.mimetype,
            cacheControl: '3600',
          });

        if (uploadError) {
          console.error('Supabase upload error:', uploadError);
          // Chain errors through the Express error handler
          throw new Error(`Failed to upload ${file.originalname}: ${uploadError.message}`);
        }

        // Get public URL for direct download
        const { data: urlData } = supabase.storage
          .from('task-files')
          .getPublicUrl(filename);

        // Save file record to database
        const [fileRecord] = await db
          .insert(files)
          .values({
            taskId: req.params.taskId,
            fileName: file.originalname,
            fileSize: file.size,
            fileType: file.mimetype,
            fileUrl: urlData.publicUrl,
            uploadedBy: req.session.userId!,
            createdAt: new Date(),
          })
          .returning();

        return fileRecord;
      })
    );

    res.status(201).json(fileRecords);
  } catch (error) {
    next(error);
  }
});

/**
 * GET /files/:id
 * Downloads a specific file by redirecting to its Supabase public URL.
 * FIX: Route changed from '/:id' to '/files/:id' to prevent collision with /api/users.
 */
router.get('/files/:id', requireAuth, async (req, res, next) => {
  try {
    const file = await db.query.files.findFirst({
      where: eq(files.id, req.params.id),
    });

    if (!file) {
      return res.status(404).json({ message: 'File not found' });
    }

    // Redirect to Supabase public URL for download
    res.redirect(file.fileUrl);
  } catch (error) {
    next(error);
  }
});

/**
 * DELETE /files/:id
 * Deletes the file record from the database and the file from Supabase Storage.
 */
router.delete('/files/:id', requireAuth, async (req, res, next) => {
  try {
    const file = await db.query.files.findFirst({
      where: eq(files.id, req.params.id),
    });

    if (!file) {
      return res.status(404).json({ message: 'File not found' });
    }

    // 1. Extract the unique file path (taskId/filename) from the URL
    // URL format: [SUPABASE_URL]/storage/v1/object/public/task-files/taskId/filename.ext
    const url = new URL(file.fileUrl);
    const pathParts = url.pathname.split('/');
    // The unique path starts two parts after '/task-files/'
    const bucketIndex = pathParts.findIndex(p => p === 'task-files');
    
    // Check if path structure is valid and slice path starting from bucket name
    if (bucketIndex === -1 || pathParts.length < bucketIndex + 3) {
      throw new Error("Invalid Supabase file URL structure.");
    }
    
    const filename = pathParts.slice(bucketIndex + 1).join('/');

    // 2. Delete from Supabase Storage
    const { error: deleteError } = await supabase.storage
      .from('task-files')
      .remove([filename]);

    if (deleteError) {
      console.error('Supabase delete error:', deleteError);
      // Log the error but proceed to delete the record if storage delete is non-critical (or handle differently)
      // For now, we log but still try to clean up DB record.
    }

    // 3. Delete from database
    await db.delete(files).where(eq(files.id, req.params.id));

    res.json({ message: 'File deleted successfully' });
  } catch (error) {
    next(error);
  }
});

export default router;
