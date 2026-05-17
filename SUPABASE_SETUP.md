# Supabase Setup Guide

This project uses Supabase for authentication and database management.

## Setup Instructions

### 1. Create Supabase Account and Project

1. Go to [Supabase](https://app.supabase.com)
2. Sign up or log in
3. Create a new project
4. Wait for the project to be created

### 2. Get Your Credentials

1. Go to your project settings
2. Find the **API** section
3. Copy:
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`

### 3. Set Environment Variables

1. Copy `.env.example` to `.env.local`
2. Paste your Supabase credentials

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

### 4. Create Database Tables

1. Go to Supabase Dashboard → SQL Editor
2. Click "New Query"
3. Copy the entire contents of `database.sql` from the root directory
4. Paste it into the SQL editor
5. Click "Run"

This will create:
- `profiles` table
- `seller_profiles` table
- RLS policies
- Indexes

### 5. Enable Authentication Methods

1. Go to **Authentication** → **Providers**
2. Ensure **Email** provider is enabled
3. Configure email settings as needed

### 6. Enable Email Confirmations (Optional)

1. Go to **Authentication** → **Email Templates**
2. Customize confirmation email if needed
3. In **Authentication** → **Settings**, configure email confirmation requirements

## Database Schema

### profiles table
- `id` (UUID) - Primary key, references auth.users(id)
- `full_name` (text) - Seller's full name
- `email` (text) - Seller's email (unique)
- `role` (text) - User role, defaults to 'seller'
- `phone` (text) - Contact phone number
- `created_at` (timestamp) - Account creation date
- `updated_at` (timestamp) - Last update date

### seller_profiles table
- `id` (UUID) - Primary key
- `user_id` (UUID) - Foreign key to profiles.id
- `business_name` (text) - Business name
- `business_description` (text) - Description of business
- `address` (text) - Business address
- `city` (text) - City
- `state` (text) - State/Province
- `country` (text) - Country
- `pincode` (text) - Postal code
- `gst_number` (text) - GST number (India)
- `pan_number` (text) - PAN number (India)
- `created_at` (timestamp) - Profile creation date
- `updated_at` (timestamp) - Last update date

## Authentication Flow

### Registration
1. User fills out registration form with account and business info
2. `registerSeller()` creates auth user with email/password
3. Profile record is created in `profiles` table
4. Seller profile is created in `seller_profiles` table
5. User is redirected to dashboard

### Login
1. User enters email and password
2. `loginSeller()` authenticates with Supabase Auth
3. Profile is verified to have role = 'seller'
4. User is redirected to dashboard

### Protected Routes
- `/seller/dashboard` requires authentication
- Middleware automatically redirects unauthenticated users to login
- Session is maintained via Supabase cookies

## File Structure

```
src/
├── app/
│   └── seller/
│       ├── register/
│       │   └── page.tsx          # Registration page
│       ├── login/
│       │   └── page.tsx          # Login page
│       └── dashboard/
│           └── page.tsx          # Protected dashboard
├── components/
│   └── seller/
│       ├── SellerRegisterForm.tsx # Registration form
│       └── SellerLoginForm.tsx    # Login form
├── lib/
│   └── supabase/
│       ├── client.ts             # Client-side Supabase
│       ├── server.ts             # Server-side Supabase
│       └── auth.ts               # Authentication functions
└── middleware.ts                  # Route protection
```

## Available Functions

### Authentication Functions (`src/lib/supabase/auth.ts`)

- `registerSeller(data)` - Create new seller account
- `loginSeller(data)` - Login seller
- `getCurrentSeller()` - Get current seller info
- `logoutSeller()` - Logout seller

## Security Notes

1. **Never commit `.env.local`** - Add to `.gitignore`
2. **Row Level Security (RLS)** - All tables have RLS policies enabled
3. **Public Anon Key** - Only expose the anon key, keep service role key private
4. **Protected Routes** - Middleware checks authentication on sensitive routes

## Troubleshooting

### "Missing Supabase environment variables"
- Ensure `.env.local` is created
- Check `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are set

### "Invalid auth credentials"
- Verify credentials in Supabase dashboard
- Ensure Email provider is enabled in Authentication settings

### Seller Data Not Saving to Database

**Problem:** Registration form submits successfully but no data appears in `profiles` or `seller_profiles` tables.

**Solution:**
1. Check that all RLS policies have been created (including INSERT policies)
2. If tables already exist without INSERT policies, add them manually:
   - Go to Supabase Dashboard → SQL Editor
   - Run these commands:

```sql
CREATE POLICY "Users can insert their own profile"
  ON profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Sellers can insert their own seller profile"
  ON seller_profiles FOR INSERT
  WITH CHECK (auth.uid() = user_id);
```

3. Ensure the registration uses the server-side action (`registerSellerAction`) not the client-side function
4. Check browser console for error messages
5. Check Supabase logs for detailed error information

### Rows are being inserted but can't view them

**Problem:** Data is saved but SELECT queries return no results.

**Solution:**
1. Ensure SELECT RLS policies exist and are correct
2. The policies check `auth.uid() = id` for profiles and `auth.uid() = user_id` for seller_profiles
3. You can temporarily disable RLS (not recommended for production) to check if data exists:
   - Go to Supabase Dashboard → Database → RLS
   - Disable RLS for profiles/seller_profiles temporarily
   - If you can see data, the issue is with RLS policies

### User profile not found
- Ensure database tables were created by running `database.sql`
- Check RLS policies are correct

### Redirect loop between login and dashboard
- Ensure middleware is properly configured
- Check authentication session is being maintained

## Next Steps

1. Test registration: Go to `/seller/register`
2. Test login: Go to `/seller/login`
3. Access dashboard: Go to `/seller/dashboard` (must be logged in)
4. Implement additional seller features as needed

## Resources

- [Supabase Documentation](https://supabase.com/docs)
- [Next.js Supabase Integration](https://supabase.com/docs/guides/auth/auth-helpers/nextjs)
- [Supabase Authentication](https://supabase.com/docs/guides/auth)
