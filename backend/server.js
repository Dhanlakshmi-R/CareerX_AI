import dns from "node:dns";

dns.setServers(["8.8.8.8", "1.1.1.1"]);

import express from 'express';
import dotenv from 'dotenv';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import mongoose from 'mongoose';
import path from 'path';
import { fileURLToPath } from 'url';
import { connectDB } from './config/db.js';
import { buildCorsOptions, describeAllowedOrigins } from './config/cors.js';
import authRoutes from './routes/authRoutes.js';
import adminAuthRoutes from './routes/adminAuthRoutes.js';
import adminDashboardRoutes from './routes/adminDashboardRoutes.js';
import adminStudentRoutes from './routes/adminStudentRoutes.js';
import adminFeedbackRoutes from './routes/adminFeedbackRoutes.js';
import adminAnnouncementRoutes from './routes/adminAnnouncementRoutes.js';
import profileRoutes from './routes/profileRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import resumeRoutes from './routes/resumeRoutes.js';
import jobRoutes from './routes/jobRoutes.js';
import skillGapRoutes from './routes/skillGapRoutes.js';
import companyRoutes from './routes/companyRoutes.js';
import companyPreparationRoutes from './routes/companyPreparationRoutes.js';
import mockInterviewRoutes from './routes/mockInterviewRoutes.js';
import feedbackRoutes from './routes/feedbackRoutes.js';
import announcementRoutes from './routes/announcementRoutes.js';
import { errorHandler, notFound } from './middleware/errorMiddleware.js';
import { rejectUnsafeInput } from './middleware/requestSanitizer.js';

dotenv.config();


export const app = express();

app.disable('x-powered-by');
if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

app.use(
  helmet({
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        defaultSrc: ["'self'"],
        // Swagger UI on /api-docs loads from unpkg and injects a small script.
        scriptSrc: ["'self'", "'unsafe-inline'", 'https://unpkg.com'],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://unpkg.com'],
        imgSrc: ["'self'", 'data:'],
        connectSrc: ["'self'"],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
        baseUri: ["'self'"],
      },
    },
    crossOriginResourcePolicy: { policy: 'same-site' },
  })
);

// Broad API throttle. Credential endpoints have their own tighter limiter.
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 600,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: { message: 'Too many requests. Please try again in a few minutes.' }
});

app.use(cors(buildCorsOptions()));
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

// Backwards compatibility for frontends built before the API moved under /api.
// Older bundles call /auth/login instead of /api/auth/login, which otherwise
// returns a 404. Requests that already use /api are untouched, so this becomes
// a no-op once every client is rebuilt.
const LEGACY_API_PREFIXES = [
  'health',
  'auth',
  'admin',
  'profile',
  'dashboard',
  'resume',
  'jobs',
  'skill-gap',
  'companies',
  'company-preparation',
  'mock-interviews',
  'feedback',
  'announcements',
];
const legacyApiPath = new RegExp(
  `^/(${LEGACY_API_PREFIXES.map((prefix) => prefix.replace(/-/g, '\\-')).join('|')})(/|\\?|$)`
);

app.use((req, res, next) => {
  if (
    req.url.startsWith('/api/') ||
    req.url === '/api' ||
    req.url.startsWith('/api-docs') ||
    req.url.startsWith('/docs')
  ) {
    return next();
  }
  if (legacyApiPath.test(req.url)) {
    req.url = `/api${req.url}`;
  }
  next();
});

app.use('/api', rejectUnsafeInput);

app.get('/api/health', (req, res) =>
  res.json({
    status: 'ok',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString(),
  })
);

app.use('/api', apiLimiter);
app.use('/api/auth', authRoutes);
app.use('/api/admin/auth', adminAuthRoutes);
app.use('/api/admin', adminDashboardRoutes);
app.use('/api/admin/students', adminStudentRoutes);
app.use('/api/admin/feedback', adminFeedbackRoutes);
app.use('/api/admin/announcements', adminAnnouncementRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/resume', resumeRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/skill-gap', skillGapRoutes);
app.use('/api/companies', companyRoutes);
app.use('/api/company-preparation', companyPreparationRoutes);
app.use('/api/mock-interviews', mockInterviewRoutes);
app.use('/api/feedback', feedbackRoutes);
app.use('/api/announcements', announcementRoutes);

// Interactive API docs (Swagger UI, loads from CDN).
// Disabled in production by default (it pulls third-party scripts from unpkg
// and would document every endpoint publicly); re-enable only for an
// intentionally exposed deployment via ENABLE_API_DOCS=true.
const enableApiDocs =
  process.env.NODE_ENV !== 'production' || process.env.ENABLE_API_DOCS === 'true';
if (enableApiDocs) {
  app.use('/api-docs/spec', express.static(path.join(process.cwd(), 'docs')));
  app.get('/api-docs', (req, res) => {
    res.send(`<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>CareerX AI API Docs</title>
    <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css" />
    <link rel="icon" href="data:," />
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
    <script>
      window.ui = SwaggerUIBundle({
        url: '/api-docs/spec/openapi.json',
        dom_id: '#swagger-ui',
        withCredentials: true,
        presets: [SwaggerUIBundle.presets.apis],
      });
    </script>
  </body>
</html>`);
  });
}

app.use(notFound);
app.use(errorHandler);

const PORT = Number(process.env.PORT) || 5000;

export const startServer = async () => {
  if (
    process.env.NODE_ENV === 'production' &&
    (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32)
  ) {
    throw new Error('JWT_SECRET must be configured with at least 32 characters in production');
  }

  await connectDB();

  // Origins are not secrets; logging the effective allowlist makes a CORS
  // misconfiguration visible in the Render logs instead of only in the browser.
  const allowedOrigins = describeAllowedOrigins();
  if (allowedOrigins.length) {
    console.log(`CORS allowed origins: ${allowedOrigins.join(', ')}`);
  } else {
    console.warn('CORS allowed origins: none configured. Set CLIENT_ORIGIN to the deployed frontend URL.');
  }

  const server = await new Promise((resolve, reject) => {
    const instance = app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      resolve(instance);
    });
    instance.on('error', reject);
  });
  return server;
};

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  startServer()
    .then((server) => {
      let shuttingDown = false;
      const shutdown = async (signal) => {
        if (shuttingDown) return;
        shuttingDown = true;
        console.log(`Received ${signal}. Shutting down gracefully...`);
        const forceExit = setTimeout(() => process.exit(1), 10000);
        forceExit.unref();
        server.close(async () => {
          try {
            await mongoose.connection.close();
          } catch (error) {
            console.error(`Error closing MongoDB connection: ${error.message}`);
          }
          clearTimeout(forceExit);
          process.exit(0);
        });
      };

      process.on('SIGINT', () => shutdown('SIGINT'));
      process.on('SIGTERM', () => shutdown('SIGTERM'));
      process.on('unhandledRejection', (reason) => {
        console.error('Unhandled promise rejection:', reason?.message || reason);
      });
    })
    .catch((error) => {
      console.error(`Failed to start server: ${error.message}`);
      process.exit(1);
    });
}
