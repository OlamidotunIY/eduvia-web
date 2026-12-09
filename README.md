# Eduvia Web

[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![TanStack](https://img.shields.io/badge/TanStack-Query%20%7C%20Table%20%7C%20Form-FF4154)](https://tanstack.com/)

> **Eduvia Web** is the unified frontend application for Eduvia — an educational operating system for tutoring organizations, teachers, parents, and K-12 learners. It combines an AI-assisted Command Center, a real-time Smart Ink Learning Board with Desmos-style interactive graphing, live scheduling, marketplace discovery, curriculum & assessment management, and Stripe-powered billing.

---

## Core Features

### 1. Authentication, Onboarding & Workspace Shell
- **Modal-First Authentication**: Unified `AuthModal` with email/password login, Google OAuth, Google One Tap, saved-account switching, and rotating refresh-token session restoration.
- **Role-Based Onboarding & Navigation**: Adaptive workspace layouts for **Platform Admins**, **Organization Owners/Admins**, **Teachers**, **Parents**, and **Students** with permission-scoped sidebar navigation, breadcrumbs, dark/light theme support, and responsive mobile drawers.
- **Multi-Organization Switching**: Seamless switching between affiliated organizations with live WebSocket session updates.

### 2. Public Marketplace & Educator Portfolios
- **Discovery & Storefronts**: Public landing page, dynamic `/subjects` catalog with curated artwork and mega-menu grouping, trending academies, and rich `AcademyDetailPage` featuring *Meet the Founder*, educator rosters, FAQs, and supported countries.
- **Public Educator Profiles (`/teachers/:userId`)**: Portable cross-organization educator portfolios displaying headline, bio, accomplishments, platform subjects, and verified career stats.
- **4-Step Marketplace Compliance Wizard**: Sequential setup flow with required-field progress counters, showcase image uploads, multi-select supported countries, public contact email, and a global **Tiptap** rich-text editor for Academic FAQs.

### 3. AI Command Center & Global AI Drawer
- **Conversational Workspace & Global Drawer**: Full-page Command Center and slide-over `GlobalAiDrawer` with lazy new chats, searchable conversation history, and edit/revert-to-composer on stop.
- **Rich Streaming Output**: Powered by `streamdown` with live Markdown, KaTeX math rendering, Shiki syntax-highlighted code blocks, Mermaid diagrams, tool-step execution traces, and source citations.
- **Human-in-the-Loop (HITL) Approvals**: Interactive approval cards for AI-proposed write actions (creating classrooms, scheduling lessons, messaging) with instant LangGraph SSE resume streaming.
- **Multimodal Composer & Voice Dictation**: Effort-level selector, workspace context & file attachments (rendered on message bubbles), decimal context-window meter, live AI token quota popover, and **WaveSurfer.js** live waveform recording with single-shot Whisper voice dictation.

### 4. Interactive Learning Board & Smart Ink Engine
- **4 Instructional Modes & Multi-Student Switcher**: Clean **Plan** (document-style AI lesson guide), **Teach**, **Classwork**, and **Assignment** workspaces with per-student live board switching and board-only fullscreen mode.
- **Always-On Smart Ink**:
  - Pressure-sensitive `perfect-freehand` ink with 1€ jitter filtering and corner-preserving curve smoothing.
  - **Draw-and-Hold** locked geometric shape snapping, double-strike-to-delete, uniform smart underline, handwriting baseline alignment, and automatic numbered/bullet list alignment.
- **Precision Toolbar & Popovers**:
  - Compact bottom toolbar with **Object Select (`V`)**, **Freehand Lasso (`L`)**, **Pan (`H`)**, **Pen (`P`)**, **Eraser (`E`)**, **Shapes & Symbols (`S`)**, and **Text (`T`)**.
  - Long-press tool popovers with persisted preferences (`localStorage`), 29-color LRU palette + custom picker, smooth capsule Area Duster & Stroke Eraser, 18 geometric shapes, and 35 drawable Math/Physics/Chemistry/Set symbols.
- **Smart Parametric Diagrams**:
  - Right-angle triangles ($90^\circ$ corner marker, `θ`/`φ` angle arcs, rotated value labels with units, edge-aligned `Opposite`/`Adjacent`/`Hypotenuse` tags), triangles with height, rectangles, and circles.
  - Object Select mode provides 4 interactive corner drag-to-resize handles, borderless transparent hover controls (`Eye` + `Tag`), and per-diagram scoped variable editing.
- **Vision Equation Detection & Desmos-Style Interactive Graphing**:
  - Lassoing handwritten ink automatically rasterizes and classifies it via Vision, showing a compact loading spinner and—when plottable—a single **Graph icon** to plot directly onto the board.
  - **Single Graph Instance per Board**: Plotting additional equations overlays them onto the existing graph card with distinct colors.
  - **Desmos-Grade Interactivity**: Large resizable card (`620×460` default, up to `980×740`), drag-to-pan, cursor-centered wheel zoom, live `(x, y)` + local slope `m` hover tracer, clickable pinned key points (`x-int`, `y-int`, `vertex`), inline equation editing, `+` multi-curve plotting, **Pin-to-Board** locking, and full persistence alongside board state.

### 5. Classrooms, Materialized Calendar & Lessons
- **Interactive Schedule Calendar**: Responsive week and month views with recurring multi-day schedule creation, past-slot guards, extra lesson & reschedule dialogs, and filter popovers.
- **Classroom & Lesson Workspaces**: Classroom overview metrics, lifecycle actions, learner roster management, and full-width lesson detail views linked directly to the Learning Board.

### 6. Billing, Stripe Checkout & Direct Parent Invitations
- **Stripe Phase 1–4 Integration**: Custom Split Card & PaymentElement checkouts, 4-plan draggable catalog carousel, AI token pack purchases, weekly flexible tuition checkout, Stripe Customer Portal, and downloadable invoice PDFs.
- **Escrow Wallet & Native Payouts**: Organization escrow wallet balance UI, withdrawal dialog, and native payout configuration.
- **Organization-to-Parent Direct Enrollment Invitations**: Direct invite UI with inline classroom creation and an adaptive parent enrollment funnel.

### 7. Curriculum, Question Bank, Assessments & Analytics
- **Curriculum Graph & Platform Subjects**: Hierarchical cross-country curriculum inspector (Canada Ontario MPM2D/MFM2P & Science, Nigeria NG-BEC/NG-SSS) with grade numbers, course codes, and Platform Admin cross-country views.
- **Question Bank & Assessments**: Organization-scoped assessment workspace and markable board submissions.
- **Lesson Reports, Student Progress & Org Analytics**: Reports hub with missing-reports tracking, student progress profiles with slide-over report drawers, and Chart.js organization analytics dashboards.

### 8. Real-Time Messaging, Notifications & Settings
- **Live Chat & Notifications**: Socket.io multi-namespace real-time messaging with emoji reactions, delivery statuses, typing indicators, and zero-polling live notification badge counts.
- **Unified Settings Dialog**: Responsive categorized settings modal covering General Profile, Educator Portfolio, Appearance, Security, A/V, Learning Board, Notifications, Family/Children, Payment Methods, AI Tokens, and Organization Billing & Roles/Permissions.

---

## Tech Stack & Architecture

- **Core**: React 19, TypeScript 5.9, Vite 8, React Router 7/8
- **Styling & UI**: Tailwind CSS v4, shadcn / Base UI primitives, Lucide Icons, fluid responsive typography
- **State & Data**: TanStack Query v5, TanStack Table v9, TanStack Form, Zustand, OpenAPI-generated TypeScript SDK (`@hey-api/openapi-ts`), Axios
- **Realtime & Media**: Socket.io Client, Perfect-Freehand, WaveSurfer.js, Tiptap v3, Streamdown + KaTeX + Shiki + Mermaid, Chart.js, Stripe.js
- **Architecture**: Feature-sliced clean architecture under `src/features/<domain>/` (`domain` / `infrastructure` / `application` / `presentation`) with shared domain entities and UI primitives in `src/shared/`.

---

## Local Domain Development

Eduvia Web runs locally with the same hostname used in production: `app.eduvia.name.ng`.

Open an elevated PowerShell once and run:

```powershell
cd E:\Projects\Eduvia\eduvia-web
pwsh -File scripts\setup-local-domain.ps1
```

The script maps `app.eduvia.name.ng` and `api.eduvia.name.ng` to `127.0.0.1`, creates a trusted local certificate using `mkcert`, and leaves certificate files untracked.

Then install dependencies and start the dev server:

```powershell
pnpm install
pnpm dev:domain
```

Open [https://app.eduvia.name.ng:5173](https://app.eduvia.name.ng:5173). Vite reads API and Socket origins from `.env.development`; production values belong in `.env.production` based on `.env.production.example`.

## Available Scripts

```powershell
pnpm dev          # Start Vite dev server on localhost
pnpm dev:domain   # Start Vite dev server bound to app.eduvia.name.ng
pnpm build        # Type-check (tsc -b) and build production bundle
pnpm lint         # Run ESLint across the repository
pnpm preview      # Preview production build locally
```
