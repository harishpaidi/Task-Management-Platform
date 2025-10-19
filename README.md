# TaskFlow - Professional Task Management Platform

A comprehensive full-stack task management system built with Node.js, React, TypeScript, and Supabase.

## Features

### Core Functionality
- **User Authentication** - Secure sign-up and login powered by Supabase Auth
- **Task Management** - Complete CRUD operations with advanced features:
  - Title, description, status (todo, in progress, completed, blocked)
  - Priority levels (low, medium, high)
  - Due dates and assignments
  - Tags and categorization
  - Soft delete functionality
  - Bulk task creation
- **Collaboration** - Real-time commenting system on tasks
- **File Attachments** - Upload, download, and manage multiple files per task using Supabase Storage
- **Advanced Filtering** - Search, filter by status/priority, sort, and paginate
- **Analytics Dashboard** - Comprehensive insights including:
  - Task distribution by status and priority
  - Completion trends over time
  - User performance metrics
  - CSV data export
- **Dark Mode** - Full dark mode support with persistent preferences
- **Responsive Design** - Mobile-first, fully responsive interface

## Tech Stack

### Frontend
- **React 18** with TypeScript
- **Wouter** for client-side routing
- **TanStack Query** (React Query) for data fetching and caching
- **Tailwind CSS** for styling
- **Shadcn/ui** for UI components
- **Recharts** for data visualization
- **Lucide React** for icons

### Backend
- **Node.js** with Express.js
- **TypeScript** for type safety
- **Supabase** for:
  - Authentication (sign up, login, session management)
  - PostgreSQL database (via Neon/Supabase)
  - File storage
- **Drizzle ORM** for database operations
- **Multer** for file upload handling
- **Security**:
  - Helmet for security headers
  - Express Rate Limit for rate limiting
  - CORS protection
  - Input sanitization with Zod

## Prerequisites

- Node.js 18+ installed
- A Supabase account and project
- Database credentials (Supabase/Neon PostgreSQL)

## Environment Variables

Create a `.env` file (or add to Replit Secrets) with the following variables:

```env
# Database
DATABASE_URL=your_supabase_postgresql_connection_string

# Supabase
SUPABASE_URL=your_supabase_project_url
SUPABASE_ANON_KEY=your_supabase_anon_key

# Session (optional, will use default if not set)
SESSION_SECRET=your_session_secret_key
```

### Getting Supabase Credentials

1. Go to [Supabase Dashboard](https://supabase.com/dashboard/projects)
2. Create a new project if you haven't already
3. In your project page, click the "Connect" button on the top toolbar
4. **DATABASE_URL**: Copy URI value under "Connection string" → "Transaction pooler"
   - Replace `[YOUR-PASSWORD]` with the database password you set for the project
5. **SUPABASE_URL** and **SUPABASE_ANON_KEY**: Go to Project Settings → API
   - Copy the Project URL and anon/public key

### Setting up Supabase Storage

1. In your Supabase dashboard, go to Storage
2. Create a new bucket called `task-files`
3. Set the bucket to **Public** (or configure RLS policies as needed)

## Installation

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd taskflow
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   - Add the required variables to Replit Secrets or create a `.env` file

4. **Push database schema**
   ```bash
   npx drizzle-kit push
   ```

5. **Start the development server**
   ```bash
   npm run dev
   ```

The application will be available at `http://localhost:5000`

## Usage

### First Time Setup

1. Navigate to the application URL
2. Click "Sign up" to create a new account
3. Fill in your name, email, and password
4. You'll be automatically logged in after registration

### Creating Tasks

1. Go to the "Tasks" page from the sidebar
2. Click "Create Task"
3. Fill in the task details:
   - Title (required)
   - Description
   - Status, Priority
   - Due date
   - Assign to a user
4. Click "Create Task"

### Managing Tasks

- **View All Tasks**: Navigate to the Tasks page
- **Filter Tasks**: Use the search bar and filter dropdowns
- **View Task Details**: Click on any task card
- **Edit Task**: Click "Edit" on the task detail page
- **Delete Task**: Click "Delete" on the task detail page
- **Add Comments**: Scroll to the comments section on task detail
- **Upload Files**: Click "Upload" in the files section

### Analytics

- Navigate to the "Analytics" page to view:
  - Task distribution charts
  - Completion trends
  - User performance metrics
- Click "Export Data" to download all tasks as CSV

## API Documentation

### Authentication Endpoints

- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/logout` - Logout user
- `GET /api/auth/me` - Get current user profile

### Task Endpoints

- `GET /api/tasks` - Get all tasks (with query params for filtering)
- `GET /api/tasks/recent` - Get recent tasks
- `GET /api/tasks/:id` - Get single task
- `POST /api/tasks` - Create new task
- `POST /api/tasks/bulk` - Bulk create tasks
- `PATCH /api/tasks/:id` - Update task
- `DELETE /api/tasks/:id` - Soft delete task

**Query Parameters for GET /api/tasks:**
- `page` - Page number (default: 1)
- `limit` - Items per page (default: 20)
- `search` - Search in title/description
- `status` - Filter by status (todo, in_progress, completed, blocked)
- `priority` - Filter by priority (low, medium, high)
- `sortBy` - Sort field (createdAt, -createdAt, dueDate, priority, title)

### Comment Endpoints

- `GET /api/tasks/:taskId/comments` - Get all comments for a task
- `POST /api/comments` - Add comment to task
- `PATCH /api/comments/:id` - Update comment
- `DELETE /api/comments/:id` - Delete comment

### File Endpoints

- `GET /api/tasks/:taskId/files` - Get all files for a task
- `POST /api/tasks/:taskId/files` - Upload files (multipart/form-data)
- `GET /api/files/:id` - Download file
- `DELETE /api/files/:id` - Delete file

### Analytics Endpoints

- `GET /api/analytics/overview` - Get overview statistics
- `GET /api/analytics/detailed` - Get detailed analytics data
- `GET /api/analytics/export` - Export tasks as CSV

### User Endpoints

- `GET /api/users` - Get all users

## Project Structure

```
taskflow/
├── client/                 # Frontend React application
│   ├── src/
│   │   ├── components/    # Reusable UI components
│   │   ├── lib/          # Utilities (auth, theme, query client)
│   │   ├── pages/        # Page components
│   │   └── App.tsx       # Main app component
│   └── index.html
├── server/                # Backend Express application
│   ├── routes/           # API route handlers
│   ├── middleware/       # Express middleware
│   ├── db.ts            # Database connection
│   ├── supabase.ts      # Supabase client
│   └── index.ts         # Server entry point
├── shared/               # Shared types and schemas
│   └── schema.ts        # Drizzle schemas and Zod validators
└── package.json
```

## Architecture Decisions

### Database Schema
- Used PostgreSQL for relational data with proper foreign keys and cascading deletes
- Implemented soft delete for tasks (deletedAt timestamp) to preserve data integrity
- Added indexes on frequently queried columns (status, priority, due_date, etc.)
- JSONB column for flexible tags array

### Authentication
- Leveraged Supabase Auth for secure, production-ready authentication
- Session management via express-session with memory store (suitable for development)
- Passwords are never stored - handled entirely by Supabase Auth

### File Storage
- Used Supabase Storage for scalable, reliable file hosting
- Public bucket for easy access (can be secured with RLS policies)
- File metadata stored in database for tracking and permissions

### Frontend State Management
- TanStack Query for server state (automatic caching, refetching, optimistic updates)
- React Context for global state (auth, theme)
- Minimized prop drilling with proper component composition

### Security
- Rate limiting on all API routes
- Helmet for security headers
- Input validation with Zod schemas
- SQL injection protection via Drizzle ORM
- XSS protection via React's built-in escaping

## Assumptions Made

1. **Users can see all tasks**: No complex permission system implemented - all authenticated users can view/edit all tasks
2. **Single team/workspace**: Application assumes a single workspace; no multi-tenancy
3. **File size limit**: 10MB per file, reasonable for documents and images
4. **Allowed file types**: Limited to common document and image formats for security
5. **Session storage**: Using in-memory session store (suitable for development; use Redis/Postgres for production)
6. **Public file access**: Uploaded files are publicly accessible via URL (can be restricted with Supabase RLS)

## Test User Credentials

You can create test users by registering through the application. For testing purposes:

**Test User 1**
- Email: demo@example.com
- Password: demo123

**Test User 2**
- Email: admin@example.com
- Password: admin123

## Future Enhancements

- **Real-time updates**: WebSocket integration for live collaboration
- **Email notifications**: Notify users of task assignments and comments
- **Advanced permissions**: Role-based access control (admin, member, viewer)
- **Task templates**: Pre-defined task structures for common workflows
- **Time tracking**: Log time spent on tasks
- **Subtasks**: Break down tasks into smaller units
- **Calendar view**: Visualize tasks by due date
- **Markdown support**: Rich text editing in descriptions and comments
- **Mobile app**: Native iOS/Android applications

## Production Deployment

Before deploying to production:

1. **Update session store**: Replace MemoryStore with Redis or PostgreSQL store
2. **Set SESSION_SECRET**: Use a strong, unique secret in environment variables
3. **Configure CORS**: Restrict allowed origins
4. **Enable HTTPS**: Set `secure: true` for cookies
5. **Review Supabase RLS**: Implement proper Row Level Security policies
6. **Set up monitoring**: Add application monitoring and error tracking
7. **Database backups**: Configure automated backups for PostgreSQL
8. **CDN**: Consider using a CDN for static assets


## Support

For issues or questions, please open an issue on the GitHub repository.
