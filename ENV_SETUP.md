# Environment Setup Guide

## Database Connection Error Fix

If you're seeing the error:
```
Error: P1001: Can't reach database server at `localhost:3306`
```

This means your MySQL server is not running or the connection string is incorrect.

## Solution

1. **Create or update your `.env` file** in the `backend` directory with:

```env
# MySQL connection string
DATABASE_URL="mysql://root:your_password@localhost:3306/jewellery_erp"

# JWT
JWT_SECRET="your-super-secret-jwt-key-change-this-in-production"
JWT_EXPIRES_IN="7d"

# Server
PORT=3000
NODE_ENV=development
```

2. **Replace the placeholders:**
   - `root` - Your MySQL username (usually `root`)
   - `your_password` - Your MySQL password
   - `localhost:3306` - MySQL default port is **3306**
   - `jewellery_erp` - Your database name

3. **Make sure MySQL is running:**
   - Check if MySQL service is running
   - Verify you can connect using a MySQL client
   - Ensure the database `jewellery_erp` exists (or create it)

4. **Common connection string formats:**

   - **Local MySQL:**
     ```
     mysql://root:password@localhost:3306/jewellery_erp
     ```

   - **MySQL with different user:**
     ```
     mysql://username:password@localhost:3306/jewellery_erp
     ```

   - **Remote MySQL:**
     ```
     mysql://username:password@hostname:3306/jewellery_erp
     ```

## Verify Your Setup

After updating `.env`, test the connection:

```bash
npm run prisma:migrate
```

If successful, you should see migration files created. Then run:

```bash
npm run prisma:seed
```

## Troubleshooting

- **Port 3306 error**: MySQL service might not be running. Start MySQL service.
- **Connection refused**: MySQL service might not be running. Check MySQL service status.
- **Authentication failed**: Check your username and password in DATABASE_URL.
- **Database doesn't exist**: Create the database first:
  ```sql
  CREATE DATABASE jewellery_erp;
  ```
- **Access denied**: Make sure your MySQL user has proper permissions:
  ```sql
  GRANT ALL PRIVILEGES ON jewellery_erp.* TO 'your_user'@'localhost';
  FLUSH PRIVILEGES;
  ```

