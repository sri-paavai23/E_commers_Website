# Amazing Store

A simple single-shop e-commerce web app built with **Next.js (App Router)**, **Tailwind CSS**, and **Supabase** (Postgres database, Auth, and Storage).

## Features

- **Customer Storefront (no login)**
  - Home page with categories and products
  - Category pages and product detail pages (image, name, price, stock status)
  - `localStorage` shopping cart
  - Order form (name, phone, address, optional note) with `"Order placed"` confirmation and no online payment
- **Admin Portal (`/admin`)**
  - Single-admin email/password login via Supabase Auth (`public.admins` allowlist; public sign-ups disabled)
  - Orders list showing customer details, items, total, and date, with `Pending` / `Completed` status toggle
  - Add, edit, and delete categories and products with Supabase Storage image uploads (`product-images` bucket)

## Setup Steps

1. **Install dependencies & copy env file**

   ```bash
   npm install
   cp .env.example .env.local
   ```

2. **Create a Supabase project**
   - In **Supabase Dashboard -> SQL Editor**, run the SQL migration in [supabase/migrations/20261226175146_initial_schema.sql](supabase/migrations/20261226175146_initial_schema.sql) (or run `npx supabase link` + `npx supabase db push`).
   - Go to **Authentication -> Sign In / Providers -> Email** and disable **Allow new users to sign up**.
   - Go to **Authentication -> Users -> Add user -> Create new user** to create your admin user, copy its `User UID`, and add it to `public.admins` in the SQL Editor:

     ```sql
     insert into public.admins (user_id, email)
     values ('YOUR-AUTH-USER-UUID', 'admin@example.com');
     ```

3. **Set `.env.local`**
   - Find your URL and keys in **Project Settings -> API Keys** and fill `.env.local`:
     - `NEXT_PUBLIC_SUPABASE_URL`
     - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
     - `SUPABASE_SECRET_KEY` (server-only — never prefix with `NEXT_PUBLIC_`)

4. **Run locally**

   ```bash
   npm run dev
   ```

   Open `http://localhost:3000` for the store and `http://localhost:3000/admin` for the admin portal.

## Deploy on Vercel

1. Push your branch to GitHub and import the repository in Vercel.
2. Add the environment variables from `.env.example` in **Vercel -> Project Settings -> Environment Variables** (`NEXT_PUBLIC_SITE_URL` set to your production `https://...` domain).
3. Update **Supabase -> Authentication -> URL Configuration** with your Vercel **Site URL**.
4. Deploy.
