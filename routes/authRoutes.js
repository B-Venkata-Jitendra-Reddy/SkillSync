const express = require('express');
const router = express.Router();
const { getLogin, postLogin, getRegister, postRegister, logout } = require('../controllers/authController');
const { isAuthenticated, redirectIfAuthenticated } = require('../middleware/auth');

// Login routes
router.get('/login', redirectIfAuthenticated, getLogin);
router.post('/login', redirectIfAuthenticated, postLogin);

// Register routes
router.get('/register', redirectIfAuthenticated, getRegister);
router.post('/register', redirectIfAuthenticated, postRegister);

// Logout
router.get('/logout', isAuthenticated, logout);

module.exports = router;