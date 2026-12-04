exports.errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  console.error('Application error:', err);

  const status = Number.isInteger(err.status) ? err.status : 500;

  const safeMessage =
    status < 500
      ? err.message
      : 'Something went wrong. Please try again later.';

  if (
    req.xhr ||
    req.headers.accept?.includes('application/json')
  ) {
    return res.status(status).json({
      success: false,
      message: safeMessage
    });
  }

  return res.status(status).send(
    status === 404
      ? 'Page not found.'
      : 'Something went wrong. Please try again later.'
  );
};


// // Global error handler middleware
// exports.errorHandler = (err, req, res, next) => {
//   console.error('Error:', err.stack);
//   const status = err.status || 500;
//   const message = err.message || 'Internal Server Error';
//   // For AJAX requests, send JSON; otherwise render error page
//   if (req.xhr || req.headers.accept && req.headers.accept.includes('json')) {
//     res.status(status).json({ error: message });
//   } else {
//     // For non-AJAX, we could render an error.ejs, but we'll redirect with flash-like message
//     // Since we don't have flash, we'll redirect to home with error param
//     res.status(status).redirect(`/?error=${encodeURIComponent(message)}`);
//   }
// };