import express, { Application } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { errorHandler } from './core/errors';
import authRoutes from './modules/auth/auth.routes';
import orgRoutes from './modules/org/org.routes';
import adminRoutes from './modules/admin/admin.routes';
import orgUsersRoutes from './modules/org-users/org-users.routes';
import activityLogsRoutes from './modules/activity-logs/activity-logs.routes';
import configRoutes from './modules/config/config.routes';

// Load environment variables
dotenv.config();

const app: Application = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check route
app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Server is running',
    timestamp: new Date().toISOString(),
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/org', orgRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/org', orgUsersRoutes); // Org user management routes
app.use('/api/activity-logs', activityLogsRoutes);
app.use('/api/config', configRoutes);

// Error handler middleware (must be last)
app.use(errorHandler);

export default app;

