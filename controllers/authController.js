const User = require('../models/User');

// Render login page
exports.getLogin = (req, res) => {
  res.render('login', { title: 'Login', error: null });
};
// exports.getLogin = (req, res) => {
//   res.render('login', { title: 'Login' });
// };

// Handle login
exports.postLogin = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.render('login', { title: 'Login', error: 'Please fill all fields' });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.render('login', { title: 'Login', error: 'Invalid credentials' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.render('login', { title: 'Login', error: 'Invalid credentials' });
    }

    // Set session
    req.session.user = {
      id: user._id,
      email: user.email,
      name: user.name
    };

    res.redirect('/dashboard');
  } catch (error) {
    console.error('Login error:', error);
    res.render('login', { title: 'Login', error: 'Server error, please try again' });
  }
};

// Render register page
exports.getRegister = (req, res) => {
  res.render('register', { title: 'Register', error: null });
};
// exports.getRegister = (req, res) => {
//   res.render('register', { title: 'Register' });
// };

// Handle registration
exports.postRegister = async (req, res) => {
  try {
    const { email, password, name } = req.body;
    if (!email || !password) {
      return res.render('register', { title: 'Register', error: 'Email and password required' });
    }

    // Check if user exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.render('register', { title: 'Register', error: 'Email already registered' });
    }

    // Create user
    const user = new User({
      email: email.toLowerCase(),
      password,
      name: name || 'Student'
    });
    await user.save();

    // Auto-login after registration
    req.session.user = {
      id: user._id,
      email: user.email,
      name: user.name
    };

    res.redirect('/dashboard');
  } catch (error) {
    console.error('Registration error:', error);
    res.render('register', { title: 'Register', error: 'Server error, please try again' });
  }
};

// Logout
exports.logout = (req, res) => {
  req.session.destroy(err => {
    if (err) {
      console.error('Logout error:', err);
    }
    res.redirect('/login');
  });
};