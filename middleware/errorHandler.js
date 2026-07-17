// Global error handler middleware
exports.errorHandler = (err, req, res, next) => {
  console.error('Error:', err.stack);
  const status = err.status || 500;
  const message = err.message || 'Internal Server Error';
  // For AJAX requests, send JSON; otherwise render error page
  if (req.xhr || req.headers.accept && req.headers.accept.includes('json')) {
    res.status(status).json({ error: message });
  } else {
    // For non-AJAX, we could render an error.ejs, but we'll redirect with flash-like message
    // Since we don't have flash, we'll redirect to home with error param
    res.status(status).redirect(`/?error=${encodeURIComponent(message)}`);
  }
};