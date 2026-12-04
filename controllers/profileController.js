
const User = require('../models/User');

exports.getProfile = (req, res) => {
  res.render('profile', {
    title: 'My Profile',
    user: req.session.user,
    error: null,
    success: null
  });
};

exports.updateProfile = async (req, res, next) => {
  try {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    if (name.length < 2 || name.length > 60) {
      return res.status(400).render('profile', {
        title: 'My Profile',
        user: req.session.user,
        error: 'Name must contain 2–60 characters.',
        success: null
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).render('profile', {
        title: 'My Profile',
        user: req.session.user,
        error: 'Enter a valid email address.',
        success: null
      });
    }

    if (password && password.length < 8) {
      return res.status(400).render('profile', {
        title: 'My Profile',
        user: req.session.user,
        error: 'New password must contain at least 8 characters.',
        success: null
      });
    }

    const user = await User.findById(req.session.user.id);

    if (!user) {
      return res.status(404).send('User not found.');
    }

    user.name = name;
    user.email = email;

    // The User model hashes the password automatically.
    if (password) {
      user.password = password;
    }

    await user.save();

    req.session.user.name = user.name;
    req.session.user.email = user.email;

    await new Promise((resolve, reject) => {
      req.session.save((err) => {
        if (err) return reject(err);
        resolve();
      });
    });

    res.render('profile', {
      title: 'My Profile',
      user: req.session.user,
      error: null,
      success: 'Profile updated successfully.'
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).render('profile', {
        title: 'My Profile',
        user: req.session.user,
        error: 'This email is already registered.',
        success: null
      });
    }

    next(error);
  }
};
