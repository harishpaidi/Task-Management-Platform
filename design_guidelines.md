# Task Management Platform - Design Guidelines

## Design Approach

**Selected Approach:** Design System with Modern Productivity Focus

**Inspiration:** Linear, Asana, and Notion - combining Linear's minimalist sophistication with Asana's functional clarity and Notion's flexible data views.

**Key Design Principles:**
- Clarity over decoration: Every element serves a function
- Spatial efficiency: Dense information without feeling cramped
- Keyboard-first interactions: Power users can navigate without mouse
- Contextual hierarchy: Important tasks and actions are visually prominent
- Consistent feedback: Loading, success, and error states are predictable

---

## Color Palette

### Light Mode
- **Background:** 0 0% 100% (pure white)
- **Surface:** 220 13% 98% (subtle warm gray)
- **Border:** 220 13% 91% (defined but soft borders)
- **Muted Text:** 220 9% 46%
- **Primary Text:** 220 13% 13% (near black with warmth)

### Dark Mode
- **Background:** 222 47% 11% (rich charcoal)
- **Surface:** 217 33% 17% (elevated surface)
- **Border:** 217 19% 27% (subtle separation)
- **Muted Text:** 215 20% 65%
- **Primary Text:** 210 40% 98% (crisp white)

### Accent Colors
- **Primary (Actions):** 263 70% 50% (vibrant purple - create/save actions)
- **Success:** 142 71% 45% (green - completed tasks)
- **Warning:** 38 92% 50% (amber - high priority)
- **Danger:** 0 84% 60% (red - delete actions)
- **Info:** 199 89% 48% (cyan - analytics/insights)

### Status Colors
- **Todo:** 220 13% 46% (neutral gray)
- **In Progress:** 221 83% 53% (blue)
- **Completed:** 142 71% 45% (green)
- **Blocked:** 0 84% 60% (red)

---

## Typography

**Font Families:**
- **Primary (UI):** Inter (Google Fonts) - exceptional readability, modern
- **Monospace (Data):** JetBrains Mono - for IDs, dates, technical info

**Type Scale:**
- **Display (32px/2rem):** Page titles, dashboard greeting (font-weight: 700)
- **H1 (24px/1.5rem):** Section headers (font-weight: 600)
- **H2 (18px/1.125rem):** Card titles, modal headers (font-weight: 600)
- **Body (14px/0.875rem):** Default text, descriptions (font-weight: 400)
- **Small (12px/0.75rem):** Metadata, timestamps, labels (font-weight: 500)
- **Tiny (11px/0.6875rem):** Badge text, tertiary info (font-weight: 500)

**Line Heights:**
- Headers: 1.2 (tight, impactful)
- Body text: 1.5 (readable, comfortable)
- Compact lists: 1.3 (information-dense)

---

## Layout System

**Spacing Scale (Tailwind Units):**
- **Micro (1, 2):** Icon padding, tight spacing
- **Small (3, 4):** Input padding, button gaps
- **Medium (6, 8):** Card padding, section spacing
- **Large (12, 16):** Page margins, major sections

**Container Widths:**
- Dashboard: `max-w-[1400px]` (wide for data tables)
- Task detail: `max-w-5xl` (focused reading)
- Forms: `max-w-2xl` (comfortable input)

**Grid Systems:**
- Dashboard cards: `grid-cols-1 md:grid-cols-2 lg:grid-cols-4` with `gap-6`
- Task list: Single column with dividers (optimal for scanning)
- Analytics charts: `grid-cols-1 lg:grid-cols-2` with `gap-8`

---

## Component Library

### Navigation
**Sidebar Navigation (Desktop):**
- Width: 240px fixed
- Dark background (222 47% 11% in light mode, 217 33% 20% in dark)
- Active item: Accent background with 10% opacity
- Icons: 20px, left-aligned with 8px gap to label

**Top Bar:**
- Height: 64px
- Contains: breadcrumbs, search, user profile, notifications
- Border bottom: 1px solid border color
- Sticky positioning

### Task Cards
**Compact List View:**
- Background: Surface color
- Border: 1px solid border color
- Padding: 12px 16px
- Hover: Slight elevation (shadow-sm)
- Left border: 3px accent based on priority (high=warning, medium=info, low=muted)

**Detailed Card View:**
- Padding: 24px
- Rounded: 8px
- Contains: Title (H2), description, metadata row (assignee, due date, status badge)
- Action buttons: Top right, icon-only, muted until hover

### Forms
**Input Fields:**
- Height: 40px (comfortable touch target)
- Padding: 10px 12px
- Border: 1.5px solid border color
- Border radius: 6px
- Focus: 2px ring in primary color with 20% opacity
- Dark mode: Background matches surface, not transparent

**Buttons:**
- **Primary:** Solid primary color, white text, 600 weight, 10px padding, rounded-md
- **Secondary:** Border 1.5px primary, primary text, transparent background
- **Ghost:** No border, muted text, hover shows surface background
- Heights: 40px (default), 32px (compact), 48px (prominent CTAs)

### Data Display
**Tables:**
- Zebra striping: Alternating surface color at 50% opacity
- Header: Bold (600), uppercase text at 11px, muted color
- Row height: 48px for comfortable scanning
- Hover: Surface background

**Badges:**
- Padding: 4px 8px
- Border radius: 4px (slightly rounded, not pills)
- Font size: 11px, weight 600
- Status colors at 15% opacity background, 100% text

**File Attachments:**
- Grid display: `grid-cols-2 md:grid-cols-4` with `gap-3`
- Card: 120px height, rounded-lg, border, contains icon + filename
- Hover: Slight scale transform (1.02) with shadow

---

## Interaction Patterns

**Drag & Drop:**
- Dragging item: Opacity 0.5, cursor grabbing
- Drop zone: 2px dashed border in primary color, background primary at 5% opacity
- Valid drop: Border solid, background 10% opacity

**Loading States:**
- Skeleton screens: Pulse animation (2s duration) in surface color
- Inline loading: 16px spinner icon next to action
- Page loading: Centered 32px spinner with fade-in

**Confirmation Modals:**
- Backdrop: Black at 40% opacity
- Modal: Max-width 480px, padding 24px, rounded-lg
- Actions: Right-aligned, danger action is red, secondary is ghost

**Empty States:**
- Centered content, max-width 400px
- Icon: 64px, muted color
- Heading: H2 weight
- Description: Muted text
- CTA: Primary button

---

## Page Layouts

### Dashboard
- Grid of 4 stat cards (tasks by status)
- Recent tasks section (list of 5-7 items)
- Activity timeline (right sidebar on large screens)
- Quick actions bar (sticky bottom on mobile)

### Task List
- Filters sidebar (left, collapsible on mobile): status, priority, assignee, date range
- Main area: Search bar + view toggles (list/board) + task cards
- Pagination: Bottom, shows "Showing X-Y of Z tasks"

### Task Detail
- Full-width hero: Task title (H1), status badge, priority indicator
- Two-column layout: Main content (left 2/3) + sidebar (right 1/3)
- Main: Description, comments thread (chronological)
- Sidebar: Metadata (assignee, dates, tags), file attachments, activity log

### Analytics
- Date range selector (top right)
- 2x2 grid of charts: status distribution (pie), completion trends (line), user performance (bar), priority breakdown (donut)
- Export button: Top right, ghost style with download icon

---

## Animations

**Use Sparingly:**
- Hover transforms: scale(1.02) on cards, 200ms ease
- Page transitions: Fade in 150ms
- Modal entry: Scale from 0.95 to 1.0, 200ms ease-out
- **No:** Page scroll animations, parallax, complex transitions

---

## Images

**When to Use:**
- Empty state illustrations: Custom SVG illustrations for "no tasks," "no files," etc.
- User avatars: 32px circles in lists, 40px in headers, 80px in profiles
- File preview thumbnails: 120x120px for image attachments
- Avoid: Hero images, decorative backgrounds, stock photos

---

## Accessibility
- Maintain WCAG AA contrast (4.5:1 for text)
- All interactive elements: min 44x44px touch target
- Focus indicators: 2px visible ring on all focusable elements
- Dark mode: Properly inverted with maintained contrast ratios
- Form inputs in dark mode: Surface background, not transparent