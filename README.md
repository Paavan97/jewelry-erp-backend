# Jewellery ERP Backend

Node.js + TypeScript backend API with Express, Prisma, MySQL, Zod validation, and JWT authentication.

## Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Create a `.env` file in the backend directory with:
   ```env
   DATABASE_URL="mysql://user:password@localhost:3306/jewellery_erp"
   JWT_SECRET="your-super-secret-jwt-key-change-this-in-production"
   JWT_EXPIRES_IN="7d"
   PORT=3000
   NODE_ENV=development
   ```

3. **Set up MySQL database:**
   - Create a MySQL database named `jewellery_erp`
   - Update the `DATABASE_URL` in `.env` with your database credentials

4. **Generate Prisma Client:**
   ```bash
   npm run prisma:generate
   ```

5. **Run database migrations:**
   ```bash
   npm run prisma:migrate
   ```

6. **Seed the database:**
   ```bash
   npm run prisma:seed
   ```
   This will create a default organization and a SUPER_ADMIN user:
   - Email: `admin@example.com`
   - Password: `admin123` (⚠️ Change this in production!)

7. **Start development server:**
   ```bash
   npm run dev
   ```

The server will start on `http://localhost:3000` (or the port specified in `.env`).

## Available Scripts

- `npm run dev` - Start development server with auto-reload
- `npm run build` - Build TypeScript to JavaScript
- `npm start` - Start production server
- `npm run prisma:generate` - Generate Prisma Client
- `npm run prisma:migrate` - Run database migrations
- `npm run prisma:seed` - Seed database with default data
- `npm run prisma:studio` - Open Prisma Studio (database GUI)

## API Endpoints

### Authentication (`/api/auth`)
- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Login user

### Organizations (`/api/org`) - Requires Authentication
- `POST /api/org` - Create organization
- `GET /api/org` - Get all organizations
- `GET /api/org/:id` - Get organization by ID
- `PUT /api/org/:id` - Update organization
- `DELETE /api/org/:id` - Delete organization

### Health Check
- `GET /health` - Server health check

## Authentication

Protected routes require a JWT token in the Authorization header:
```
Authorization: Bearer <your-jwt-token>
```

## Project Structure

```
backend/
  src/
    app.ts              # Express app configuration
    server.ts           # Server entry point
    core/
      db.ts            # Prisma client
      auth.ts          # Authentication utilities
      errors.ts        # Error handling
    modules/
      auth/            # Authentication module
      org/             # Organization module
    middleware/
      authMiddleware.ts # JWT authentication middleware
    types/
      index.d.ts       # TypeScript type definitions
  prisma/
    schema.prisma      # Prisma schema
```

