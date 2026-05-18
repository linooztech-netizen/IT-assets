# IT Assets Dashboard

A full-stack web app to manage IT assets across all retail stores — built with **Next.js 14** + **Supabase**.

---

## Features

| Feature | Description |
|---------|-------------|
| **Role-based access** | Admin · Manager · Operations Executive (OE) |
| **Asset tracking** | Serial number, category, store, status, purchase date, notes |
| **Asset categories** | PDA Scanner, Desktop, Laptop, Charging Port, Handheld Scanner, Scanning Printer, Barcode Printer, and more |
| **Status tracking** | Working · Damaged · Under Repair · Retired |
| **Weekly audits** | Per-store weekly audit workflow — check each device's condition |
| **Dashboard** | Overall numbers by store, category, and status |
| **Store management** | Admin can add/edit stores |
| **User management** | Admin/Manager can add OE users and assign them to stores |

---

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Database + Auth**: Supabase (PostgreSQL + Row Level Security)
- **Styling**: Tailwind CSS
- **Icons**: Lucide React

---

## Setup Instructions

### 1. Create a Supabase Project

1. Go to [supabase.com](https://supabase.com) and create a new project
2. Once created, go to **Project Settings → API**
3. Copy your **Project URL** and **anon public** key

### 2. Run the Database Migration

1. In Supabase, open the **SQL Editor**
2. Paste the contents of `supabase/migrations/001_initial.sql`
3. Click **Run**

### 3. Configure Environment Variables

Create a `.env.local` file in the project root:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here
```

> The **service role key** is needed for creating users from the dashboard (Settings → API → service_role).  
> **Keep it secret — never expose it client-side.**

### 4. Create the First Admin User

1. In Supabase, go to **Authentication → Users → Add User**
2. Create your admin email/password
3. Then in the **SQL Editor**, run:

```sql
UPDATE profiles SET role = 'admin' WHERE id = '<paste-user-id-here>';
```

### 5. Install Dependencies and Run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — you'll be redirected to the login page.

---

## Role Permissions

| Action | Admin | Manager | OE |
|--------|-------|---------|-----|
| View all stores' assets | ✅ | ✅ | Own store only |
| Add / Edit assets | ✅ | ✅ | ✅ (own store) |
| Delete assets | ✅ | ✅ | ❌ |
| Conduct audits | ✅ | ✅ | ✅ |
| Manage stores | ✅ | ❌ | ❌ |
| Add users / assign stores | ✅ | ✅ (OE only) | ❌ |

---

## Asset Status Definitions

| Status | Meaning |
|--------|---------|
| **Working** | Device is fully operational |
| **Damaged** | Device has physical or functional damage |
| **Under Repair** | Device sent for repair, temporarily unavailable |
| **Retired** | Device decommissioned, no longer in use |

---

## Weekly Audit Workflow

1. Go to **Audits** → Click **New Audit**
2. Select the store and click **Create**
3. Open the audit → mark each device as Working / Damaged / Under Repair / Missing
4. Add notes for non-working devices
5. Click **Save Audit Progress** — status auto-updates to `completed` when all devices are checked

---

## Project Structure

```
IT-assets/
├── app/
│   ├── (auth)/login/          # Login page
│   ├── (dashboard)/
│   │   ├── dashboard/         # Overview stats
│   │   ├── assets/            # Asset list + add/edit
│   │   ├── audits/            # Audit list
│   │   │   └── [id]/          # Conduct audit
│   │   ├── stores/            # Store management
│   │   └── users/             # User management
│   └── api/users/             # Server-side user creation API
├── components/
│   ├── layout/Sidebar.tsx
│   ├── dashboard/StatsCard.tsx
│   └── assets/AssetModal.tsx
├── lib/
│   ├── supabase/              # Supabase client/server helpers
│   └── types.ts               # TypeScript types
└── supabase/migrations/
    └── 001_initial.sql        # Full DB schema + RLS policies
```
