import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { errorHandler, notFound } from './middleware/errorMiddleware.js';
import adminRoutes from './routes/adminRoutes.js';
import authRoutes from './routes/authRoutes.js';
import eventRoutes from './routes/eventRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import registrationRoutes from './routes/registrationRoutes.js';

const app = express();

// Security headers
app.use(helmet());

// Strict CORS configuration allowing React frontend origin
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim());

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      const err = new Error(`CORS policy does not allow access from origin: ${origin}`);
      err.statusCode = 403;
      return callback(err);
    },
    credentials: true,
  })
);

// Request body parsing
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Health check route
app.get('/api/health', (_req, res) => {
  res.status(200).json({
    success: true,
    status: 'ok',
    service: 'campusconnect-api',
    timestamp: new Date().toISOString(),
  });
});

// Phase 3 Routes: Authentication
app.use('/api/auth', authRoutes);

// Phase 5-6 Routes: Event Management & Public Discovery
app.use('/api/events', eventRoutes);

// Phase 7-9 Routes: Registrations, Payments & Notifications
app.use('/api/registrations', registrationRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/notifications', notificationRoutes);

// Phase 10 Routes: Administration & Reports
app.use('/api/admin', adminRoutes);

// Centralized 404 & Error Handlers
app.use(notFound);
app.use(errorHandler);

export default app;
