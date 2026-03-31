# 🚀 TaskFlow: Full-Stack Task Management System

A production-ready Enterprise Task Management system built with Next.js 14, Tailwind CSS, and Supabase.

## ✨ Key Features

- **Admin & User Roles**: Role-based access control (RBAC) via Supabase Auth and RLS.
- **Real-time Updates**: Live task status and notification alerts using PostgreSQL change data capture (CDC).
- **MOV Verification**: Mode of Verification with image uploads (Supabase Storage) or link submissions.
- **Deadline Alerts**: Automated notifications 4 hours before and at deadlines via Vercel Cron.
- **Audit Trail**: Full activity logging for every task event.
- **Premium UI**: Dark mode support, smooth animations (Framer Motion), and responsive mobile-first design.

---

## 🛠️ Tech Stack

- **Frontend**: Next.js 14 (App Router), Tailwind CSS, Zustand, Framer Motion, Lucide React.
- **Backend/Auth**: Supabase (Postgres, Auth, Storage, Realtime).
- **Deployment**: Vercel.

---

## 🚀 Getting Started

### 1. Supabase Setup
1. Create a new project at [supabase.com](https://supabase.com).
2. Go to the **SQL Editor** and execute the scripts in order:
   - `supabase/schema.sql` (Tables + Triggers)
   - `supabase/rls.sql` (RLS Policies)
   - `supabase/seed.sql` (Sample Data - optional)
3. Go to **Project Settings -> API** and copy your `URL` and `Anon Key`.
4. Create a **Storage Bucket** named `task-submissions` and set its privacy to **Public** for demo purposes (or configure private policies).

### 2. Environment Variables
Create a `.env.local` file in the root directory:
```env
NEXT_PUBLIC_SUPABASE_URL=your_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key (found in settings -> API)
CRON_SECRET=random_string_for_cron_security
```

### 3. Installation & Local Development
```bash
npm install
npm run dev
```

---

## ⏰ Notifications & Cron Jobs
TaskFlow uses **Vercel Cron** to monitor deadlines. 
- The endpoint is located at `/api/cron/notify`.
- It identifies tasks due within 4 hours and sends a `deadline_warning` notification.
- It automatically marks past-due tasks as `overdue`.

In production, Vercel will trigger this based on `vercel.json`. For local testing, you can hit the GET endpoint manually.

---

## 📱 Mobile Conversion
This app is built with **Capacitor** compatibility in mind.
1. Build the project: `npm run build`
2. Initialize Capacitor: `npx cap init TaskFlow [bundle-id]`
3. Add platforms: `npx cap add ios` / `npx cap add android`
4. Sync: `npx cap sync`

---

## 🛡️ Security & RLS
Everything is secured at the database layer:
- **Profiles**: Publicly viewable, editable only by owner.
- **Tasks**: Viewable by assigned user or admins; creation restricted to admins.
- **Submissions**: Viewable by owner or admin; creation restricted to assigned user.
- **Notifications**: Viewable only by owner.
