require('dotenv').config();

const express = require('express');
const session = require('express-session');
const MongoStore = require('connect-mongo').MongoStore;
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');

const { connectDB } = require('./config/database');
const { sessionConfig } = require('./config/session');

const authRoutes = require('./routes/authRoutes');
const analysisRoutes = require('./routes/analysisRoutes');

const { errorHandler } = require('./middleware/errorHandler');
const { formatRecommendation } = require('./utils/helpers');

const app = express();
const PORT = process.env.PORT || 3000;

if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

app.disable('x-powered-by');

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.locals.formatRecommendation = formatRecommendation;

// Security headers.
// CSP is disabled for now because the existing EJS pages use
// inline scripts/styles and external CDN assets.
app.use(helmet({
  contentSecurityPolicy: false
}));

// Request body limits.
app.use(express.urlencoded({
  extended: false,
  limit: '20kb'
}));

app.use(express.json({
  limit: '20kb'
}));

// Static assets.
app.use(express.static(path.join(__dirname, 'public'), {
  maxAge: process.env.NODE_ENV === 'production' ? '1d' : 0,
  etag: true
}));

// Session storage.
app.use(session({
  ...sessionConfig,

  store: MongoStore.create({
    mongoUrl: process.env.MONGODB_URI,
    collectionName: 'sessions',
    touchAfter: 24 * 3600
  })
}));

// Make authenticated user available in EJS.
app.use((req, res, next) => {
  res.locals.user = req.session?.user || null;
  next();
});

// Rate limiting.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    message: 'Too many authentication attempts. Try again later.'
  }
});

const analysisLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    message: 'Analysis limit reached. Please try again later.'
  }
});

const roadmapLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    message: 'Roadmap generation limit reached. Please try again later.'
  }
});

const jobDescriptionLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    message: 'Job description analysis limit reached. Please try again later.'
  }
});

const skillProgressLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 60,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    message: 'Too many skill progress updates. Please try again later.'
  }
});

// Apply limits.
app.use(['/login', '/register'], authLimiter);
app.use('/analyze', analysisLimiter);
app.use('/roadmap', roadmapLimiter);
app.use('/skill-progress', skillProgressLimiter);
app.post('/roadmap/:analysisId/generate', roadmapLimiter);
app.post('/job-description/:analysisId/analyze', jobDescriptionLimiter);

// Application routes.
app.use('/', authRoutes);
app.use('/', analysisRoutes);

// 404 handler.
app.use((req, res) => {
  res.status(404).send('Page not found.');
});

// Global error handler.
app.use(errorHandler);

// Start only after MongoDB connects.
const startServer = async () => {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log(`SkillSync running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Unable to start SkillSync:', error.message);
    process.exit(1);
  }
};

startServer();


// require('dotenv').config();
// const express = require('express');
// const session = require('express-session');
// const MongoStore = require('connect-mongo').MongoStore;
// const path = require('path');
// const mongoose = require('mongoose');
// const { connectDB } = require('./config/database');
// const { sessionConfig } = require('./config/session');
// const authRoutes = require('./routes/authRoutes');
// const analysisRoutes = require('./routes/analysisRoutes');
// const { errorHandler } = require('./middleware/errorHandler');
// const { formatRecommendation } = require('./utils/helpers');

// const app = express();
// const PORT = process.env.PORT || 3000;

// // Connect to MongoDB
// connectDB();

// // View engine setup
// app.set('view engine', 'ejs');
// app.set('views', path.join(__dirname, 'views'));

// app.locals.formatRecommendation = formatRecommendation;

// // Middleware
// app.use(express.urlencoded({ extended: true }));
// app.use(express.json());
// app.use(express.static(path.join(__dirname, 'public')));

// // Session configuration with MongoStore
// app.use(session({
//   ...sessionConfig,
//   store: MongoStore.create({
//     mongoUrl: process.env.MONGODB_URI,
//     touchAfter: 24 * 3600 // lazy session update
//   })
// }));

// // Make user available in all views
// app.use((req, res, next) => {
//   res.locals.user = req.session.user || null;
//   next();
// });

// // Routes
// app.use('/', authRoutes);
// app.use('/', analysisRoutes);

// // Error handling middleware (should be last)
// app.use(errorHandler);

// // Start server
// app.listen(PORT, () => {
//   console.log(`🚀 SkillSync running on http://localhost:${PORT}`);
// });