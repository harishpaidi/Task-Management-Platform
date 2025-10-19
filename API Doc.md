# TaskFlow - Task Management Platform

## Overview

TaskFlow is a comprehensive full-stack task management system designed for teams and individuals to manage tasks, collaborate, and track productivity. The platform provides complete CRUD operations for tasks with advanced features including real-time commenting, file attachments via Supabase Storage, analytics dashboards with data visualization, and a modern responsive UI with dark mode support.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework & Routing**
- React 18 with TypeScript for type safety and modern component patterns
- Wouter for lightweight client-side routing (alternative to React Router)
- Component-based architecture with reusable UI components via Shadcn/ui

**State Management & Data Fetching**
- TanStack Query (React Query) for server state management, caching, and data synchronization
- Custom query client configuration with authentication-aware error handling
- Context-based auth state management (AuthContext) for user sessions
- Theme state managed via React Context with localStorage persistence

**UI Design System**
- Tailwind CSS for utility-first styling with custom design tokens
- Shadcn/ui component library (Radix UI primitives) for accessible, composable components
- Custom color system supporting both light and dark modes with CSS variables
- Responsive design with mobile-first approach using Tailwind breakpoints
- Design inspiration from Linear, Asana, and Notion (documented in design_guidelines.md)

**Data Visualization**
- Recharts library for analytics dashboards (pie charts, bar charts, line charts)
- Custom chart configurations matching the application's design system

### Backend Architecture

**Server Framework**
- Express.js on Node.js with TypeScript
- Session-based authentication using express-session with MemoryStore
- Security middleware: Helmet for headers, express-rate-limit for API protection, CORS handling

**Database & ORM**
- PostgreSQL database (provisioned via Neon/Supabase)
- Drizzle ORM for type-safe database operations with schema-driven approach
- Database schema defines users, tasks, comments, and files tables
- Soft delete pattern implemented for tasks (deletedAt timestamp)

**API Structure**
- RESTful API design with route separation by resource:
  - `/api/auth` - Authentication endpoints (register, login, logout, session management)
  - `/api/tasks` - Task CRUD operations with filtering, sorting, and pagination
  - `/api/tasks/:taskId/comments` - Nested comment resources
  - `/api/tasks/:taskId/files` - File attachment management
  - `/api/analytics` - Analytics and reporting endpoints
  - `/api/users` - User listing for task assignments
- Middleware chain: authentication guards (requireAuth), error handling, request logging

**File Upload Handling**
- Multer middleware for multipart form data processing
- Files stored in Supabase Storage buckets (not local filesystem)
- File type validation and size limits (10MB max)
- Metadata tracking in PostgreSQL files table

### Authentication & Authorization

**Supabase Auth Integration**
- Supabase Auth for user sign-up and login (email/password)
- Session tokens stored in express-session and synchronized with Supabase
- Session cookie configuration with httpOnly, secure flags for production
- Frontend AuthProvider manages user state and provides login/register/logout methods
- Protected routes via ProtectedRoute component that checks auth state

**Session Management**
- Server-side sessions with MemoryStore (in-memory storage)
- Session persistence: 7-day cookie expiration
- Session secret from environment variable (SESSION_SECRET)

### External Dependencies

**Supabase Services**
- **Supabase Auth**: User authentication and session management
- **Supabase Storage**: File attachment storage and retrieval
- **PostgreSQL Database**: Hosted via Supabase/Neon, accessed through connection pooling (@neondatabase/serverless)

**Key Environment Variables Required**
- `DATABASE_URL` - PostgreSQL connection string
- `SUPABASE_URL` - Supabase project URL
- `SUPABASE_ANON_KEY` - Supabase anonymous/public API key
- `SESSION_SECRET` - Express session encryption key

**Third-Party Libraries**
- bcryptjs: Password hashing (note: may not be actively used if Supabase Auth handles passwords)
- Recharts: Chart rendering for analytics
- Radix UI: Accessible UI component primitives
- Lucide React: Icon library
- date-fns or similar for date handling

**Development Tools**
- Vite: Frontend build tool and dev server with HMR
- esbuild: Backend bundling for production
- tsx: TypeScript execution for development
- Drizzle Kit: Database schema migrations and management

### Data Flow Patterns

**Task Management Flow**
1. Frontend form submission → React Hook Form validation
2. TanStack Query mutation → API request to `/api/tasks`
3. Express route handler → Drizzle ORM database operation
4. Response → Query cache invalidation → UI update

**File Upload Flow**
1. File selection in browser → Multer processes multipart data
2. File uploaded to Supabase Storage bucket
3. File metadata (URL, name, size) saved to PostgreSQL files table
4. Frontend fetches file list via `/api/tasks/:taskId/files`

**Analytics Data Aggregation**
- SQL aggregation queries using Drizzle ORM's SQL builder
- Computed metrics (status distribution, priority counts, completion trends)
- CSV export functionality for data portability

### Build & Deployment

**Development Mode**
- Concurrent Vite dev server (frontend) and tsx server (backend)
- Hot module replacement for React components
- Server restart on backend changes

**Production Build**
- Frontend: Vite builds React app to `dist/public`
- Backend: esbuild bundles server code to `dist/index.js`
- Static file serving of built frontend from Express

**Database Management**
- Schema defined in `shared/schema.ts` (shared between client and server)
- Drizzle Kit for schema migrations: `npm run db:push`
- Connection pooling via @neondatabase/serverless for serverless environments