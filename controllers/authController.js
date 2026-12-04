const User = require('../models/User');

const regenerateSession = (req) =>
  new Promise((resolve, reject) => {
    req.session.regenerate((err) => {
      if (err) return reject(err);
      resolve();
    });
  });

const saveSession = (req) =>
  new Promise((resolve, reject) => {
    req.session.save((err) => {
      if (err) return reject(err);
      resolve();
    });
  });

const setUserSession = (req, user) => {
  req.session.user = {
    id: user._id.toString(),
    name: user.name,
    email: user.email
  };
};

exports.getLogin = (req, res) => {
  res.render('login', {
    title: 'Login',
    error: null
  });
};

exports.postLogin = async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    if (!email || !password) {
      return res.status(400).render('login', {
        title: 'Login',
        error: 'Please enter your email and password.'
      });
    }

    const user = await User.findOne({ email }).select('+password');

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).render('login', {
        title: 'Login',
        error: 'Invalid email or password.'
      });
    }

    await regenerateSession(req);
    setUserSession(req, user);
    await saveSession(req);

    res.redirect('/dashboard');
  } catch (error) {
    next(error);
  }
};

exports.getRegister = (req, res) => {
  res.render('register', {
    title: 'Register',
    error: null
  });
};

exports.postRegister = async (req, res, next) => {
  try {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    if (name.length < 2 || name.length > 60) {
      return res.status(400).render('register', {
        title: 'Register',
        error: 'Name must contain 2–60 characters.'
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).render('register', {
        title: 'Register',
        error: 'Please enter a valid email address.'
      });
    }

    if (password.length < 8) {
      return res.status(400).render('register', {
        title: 'Register',
        error: 'Password must contain at least 8 characters.'
      });
    }

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(409).render('register', {
        title: 'Register',
        error: 'This email is already registered.'
      });
    }

    const user = await User.create({
      name,
      email,
      password
    });

    await regenerateSession(req);
    setUserSession(req, user);
    await saveSession(req);

    res.redirect('/dashboard');
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).render('register', {
        title: 'Register',
        error: 'This email is already registered.'
      });
    }

    next(error);
  }
};

exports.logout = async (req, res, next) => {
  try {
    await new Promise((resolve, reject) => {
      req.session.destroy((err) => {
        if (err) return reject(err);
        resolve();
      });
    });

    res.clearCookie('skillsync.sid');
    res.redirect('/login');
  } catch (error) {
    next(error);
  }
};



// const User = require('../models/User');

// // Render login page
// exports.getLogin = (req, res) => {
//   res.render('login', { title: 'Login', error: null });
// };
// // exports.getLogin = (req, res) => {
// //   res.render('login', { title: 'Login' });
// // };

// // Handle login
// exports.postLogin = async (req, res) => {
//   try {
//     const { email, password } = req.body;
//     if (!email || !password) {
//       return res.render('login', { title: 'Login', error: 'Please fill all fields' });
//     }

//     const user = await User.findOne({ email: email.toLowerCase() });
//     if (!user) {
//       return res.render('login', { title: 'Login', error: 'Invalid credentials' });
//     }

//     const isMatch = await user.comparePassword(password);
//     if (!isMatch) {
//       return res.render('login', { title: 'Login', error: 'Invalid credentials' });
//     }

//     // Set session
//     req.session.user = {
//       id: user._id,
//       email: user.email,
//       name: user.name
//     };

//     res.redirect('/dashboard');
//   } catch (error) {
//     console.error('Login error:', error);
//     res.render('login', { title: 'Login', error: 'Server error, please try again' });
//   }
// };

// // Render register page
// exports.getRegister = (req, res) => {
//   res.render('register', { title: 'Register', error: null });
// };
// // exports.getRegister = (req, res) => {
// //   res.render('register', { title: 'Register' });
// // };

// // Handle registration
// exports.postRegister = async (req, res) => {
//   try {
//     const { email, password, name } = req.body;
//     if (!email || !password) {
//       return res.render('register', { title: 'Register', error: 'Email and password required' });
//     }

//     // Check if user exists
//     const existingUser = await User.findOne({ email: email.toLowerCase() });
//     if (existingUser) {
//       return res.render('register', { title: 'Register', error: 'Email already registered' });
//     }

//     // Create user
//     const user = new User({
//       email: email.toLowerCase(),
//       password,
//       name: name || 'Student'
//     });
//     await user.save();

//     // Auto-login after registration
//     req.session.user = {
//       id: user._id,
//       email: user.email,
//       name: user.name
//     };

//     res.redirect('/dashboard');
//   } catch (error) {
//     console.error('Registration error:', error);
//     res.render('register', { title: 'Register', error: 'Server error, please try again' });
//   }
// };

// // Logout
// exports.logout = (req, res) => {
//   req.session.destroy(err => {
//     if (err) {
//       console.error('Logout error:', err);
//     }
//     res.redirect('/login');
//   });
// };