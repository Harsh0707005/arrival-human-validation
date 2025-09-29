# Authentication Setup Instructions

## What Was Implemented

### 1. Database Schema Changes
- **New Table**: `DataAnnotater` with fields:
  - `id` (auto-increment primary key)
  - `name` (string)
  - `email` (unique string)
  - `password` (hashed string)
  - `createdAt`, `updatedAt` (timestamps)
  
- **Product Table Update**: Added `validatedBy` field that links to `DataAnnotater`

### 2. Migration
- Created manual migration in `/workspace/prisma/migrations/20250929000001_add_data_annotater/migration.sql`
- Migration includes table creation, indexes, and foreign key constraints

### 3. Authentication System
- **JWT-based authentication** with cookies
- Password hashing using bcryptjs
- Authentication utilities in `/workspace/lib/auth.ts`
- Middleware protection for `/validate` route

### 4. API Routes Created
- `/api/register` - Register new data annotaters
- `/api/login` - Login with email/password
- `/api/logout` - Clear auth cookies
- `/api/me` - Get current authenticated user
- Updated `/api/submit-validation` - Now requires authentication and links annotater to product

### 5. UI Pages Created
- `/login` - Login page with email/password form
- `/register` - Registration page for new annotaters
- Updated `/validate` - Shows logged-in user info with logout button
- Updated home page `/` - Navigation to login/register

## Setup Steps

1. **Install Dependencies**:
   ```bash
   npm install
   ```

2. **Set Environment Variable**:
   Create a `.env` file based on `.env.example`:
   ```
   DATABASE_URL="your-postgresql-connection-string"
   JWT_SECRET="your-secure-secret-key"
   ```

3. **Run Migration**:
   ```bash
   npx prisma migrate deploy
   ```
   Or if you want to generate the client without deploying:
   ```bash
   npx prisma generate
   ```

4. **Create First Annotater** (Optional):
   You can either:
   - Use the `/register` page to create an account through the UI
   - Manually insert into database using Prisma Studio or SQL

5. **Start Application**:
   ```bash
   npm run dev
   ```

## How It Works

1. **User Registration**: Users can register at `/register` with name, email, and password
2. **Login**: Users login at `/login` - JWT token is stored in httpOnly cookie
3. **Protected Route**: `/validate` page is protected - redirects to login if not authenticated
4. **Validation Tracking**: When a user submits a product validation:
   - System checks authentication
   - Links the `validatedBy` field to the authenticated annotater's ID
   - All validations are tracked per user

## Security Features
- Passwords are hashed with bcrypt (10 salt rounds)
- JWT tokens stored in httpOnly cookies (prevents XSS)
- Tokens expire after 7 days
- Middleware automatically protects the validate route
- All validation submissions require authentication

## Files Modified/Created

### Schema & Migrations
- `prisma/schema.prisma` - Added DataAnnotater model and validatedBy field
- `prisma/migrations/20250929000001_add_data_annotater/migration.sql` - Manual migration
- `prisma/migrations/migration_lock.toml` - Migration lock file

### Authentication
- `lib/auth.ts` - JWT and password utilities
- `middleware.ts` - Route protection middleware

### API Routes
- `app/api/login/route.ts` - Login endpoint
- `app/api/logout/route.ts` - Logout endpoint  
- `app/api/register/route.ts` - Registration endpoint
- `app/api/me/route.ts` - Get current user endpoint
- `app/api/submit-validation/route.ts` - Updated to require auth and link annotater

### UI Pages
- `app/login/page.tsx` - Login page
- `app/register/page.tsx` - Registration page
- `app/validate/page.tsx` - Updated with auth check and logout
- `app/page.tsx` - Updated home page with navigation

### Configuration
- `package.json` - Added JWT and bcrypt dependencies
- `.env.example` - Environment variable template