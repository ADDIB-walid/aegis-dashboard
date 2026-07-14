import express from 'express';
import session from 'express-session';
import MongoStore from 'connect-mongo';
import path from 'path';
import { fileURLToPath } from 'url';
import config from '../config/config.js';
import authRoutes from './routes/auth.js';
import dashboardRoutes from './routes/dashboard.js';
import apiRoutes from './routes/api.js';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import mongoSanitize from 'express-mongo-sanitize';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * Creates and configures the Express dashboard app.
 *
 * @returns {express.Express}
 */
export function createDashboard() {
  const app = express();

  // ── View Engine ──────────────────────────────
  app.set('view engine', 'ejs');
  app.set('views', path.join(__dirname, 'views'));

  // ── Middleware ────────────────────────────────
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'", "https://va.vercel-scripts.com"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com"],
        imgSrc: ["'self'", "data:", "https://cdn.discordapp.com"],
        connectSrc: ["'self'", "https://va.vercel-scripts.com"],
      },
    },
  }));

  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 150, // Limit each IP to 150 requests per windowMs
    message: 'Too many requests from this IP, please try again after 15 minutes',
    standardHeaders: true,
    legacyHeaders: false,
  });
  app.use(limiter);

  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use(mongoSanitize());
  app.use(express.static(path.join(__dirname, '..', 'public')));

  // ── Sessions (stored in MongoDB) ─────────────
  app.use(
    session({
      secret: config.sessionSecret,
      resave: false,
      saveUninitialized: false,
      store: MongoStore.create({
        mongoUrl: config.mongoUri,
        collectionName: 'sessions',
        ttl: 7 * 24 * 60 * 60, // 7 days
      }),
      cookie: {
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
      },
    })
  );

  // ── Inject user into all views ───────────────
  app.use((req, res, next) => {
    res.locals.user = req.session.user || null;
    res.locals.path = req.path;
    res.locals.botAvatarUrl = '/icon_round.png'; // Use local static icon since bot cache isn't accessible
    next();
  });

  // ── Routes ───────────────────────────────────
  app.use('/auth', authRoutes);
  app.use('/dashboard', dashboardRoutes);
  app.use('/api', apiRoutes);

  // Landing page
  app.get('/', (req, res) => {
    res.render('index', {
      botName: 'Aegis Bot',
      guildCount: 'Many', // We could fetch from BotState later
      userCount: 'Thousands',
    });
  });

  // 404
  app.use((req, res) => {
    res.status(404).render('index', {
      botName: 'Aegis Bot',
      guildCount: 0,
      userCount: 0,
      error: 'Page not found',
    });
  });

  return app;
}

/**
 * Starts the Express server.
 * @param {express.Express} app
 */
export function startDashboard(app) {
  return new Promise((resolve) => {
    app.listen(config.port, () => {
      console.log(`🌐 Dashboard running at http://localhost:${config.port}`);
      resolve();
    });
  });
}
