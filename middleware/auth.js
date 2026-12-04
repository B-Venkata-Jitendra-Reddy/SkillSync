
exports.isAuthenticated = (req, res, next) => {
  if (req.session?.user?.id) {
    return next();
  }

  return res.redirect('/login');
};

exports.redirectIfAuthenticated = (req, res, next) => {
  if (req.session?.user?.id) {
    return res.redirect('/dashboard');
  }

  next();
};


// // Check if user is authenticated
// exports.isAuthenticated = (req, res, next) => {
//   if (req.session && req.session.user) {
//     return next();
//   }
//   res.redirect('/login');
// };

// // Redirect if already authenticated (for login/register pages)
// exports.redirectIfAuthenticated = (req, res, next) => {
//   if (req.session && req.session.user) {
//     return res.redirect('/dashboard');
//   }
//   next();
// };