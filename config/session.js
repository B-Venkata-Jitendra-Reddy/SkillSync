const session = require('express-session');

const sessionSecret = process.env.SESSION_SECRET;

if (!sessionSecret || sessionSecret.length < 32) {
  throw new Error(
    'SESSION_SECRET must be configured and contain at least 32 characters.'
  );
}

const sessionConfig = {
  name: 'skillsync.sid',
  secret: sessionSecret,
  resave: false,
  saveUninitialized: false,
  rolling: true,

  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 1000 * 60 * 60 * 24 * 7
  }
};

module.exports = { sessionConfig };


// const session = require('express-session');

// const sessionConfig = {
//   secret: process.env.SESSION_SECRET || 'fallback_secret_change_me',
//   resave: false,
//   saveUninitialized: false,
//   cookie: {
//     secure: process.env.NODE_ENV === 'production',
//     httpOnly: true,
//     maxAge: 1000 * 60 * 60 * 24 * 7 // 1 week
//   }
// };

// module.exports = { sessionConfig };