const express = require('express')
const router = express.Router()
const {
  getDashboard,
  postAnalyze,
  getHistory,
  downloadReport
} = require('../controllers/analysisController')
const {
  getProfile,
  updateProfile
} = require('../controllers/profileController')
const { isAuthenticated } = require('../middleware/auth')
const {
  getRoadmapPage,
  generateRoadmap
} = require('../controllers/roadmapController')
const {
  getJobDescriptionPage,
  analyzeJobDescription
} = require('../controllers/jobDescriptionController')
const {
  getSkillProgressPage,
  addSkill,
  updateSkillStatus,
  deleteSkill
} = require('../controllers/skillProgressController')
const { getCoveragePage } = require('../controllers/coverageController')
const { upload } = require('../middleware/upload')

// Public landing page.
router.get('/', (req, res) => {
  res.render('index', { title: 'SkillSync' })
})

router.get('/get-started', (req, res) => {
  res.redirect(req.session?.user ? '/dashboard' : '/login')
})

// Protected application routes.
router.get('/dashboard', isAuthenticated, getDashboard)

router.post('/analyze', isAuthenticated, upload.single('syllabus'), postAnalyze)

router.get('/history', isAuthenticated, getHistory)

router.get('/report/:id', isAuthenticated, downloadReport)

// ===================================
// FEATURE 2: LEARNING ROADMAP ROUTES
// ===================================
router.get('/roadmap/:analysisId', isAuthenticated, getRoadmapPage)

// ===================================
// FEATURE 3: CURRICULUM COVERAGE SCORE
// ===================================
router.get('/coverage/:analysisId', isAuthenticated, getCoveragePage)

// ===================================
// FEATURE 4: JOB DESCRIPTION ANALYZER
// ===================================
router.get(
  '/job-description/:analysisId',
  isAuthenticated,
  getJobDescriptionPage
)

router.post(
  '/job-description/:analysisId/analyze',
  isAuthenticated,
  analyzeJobDescription
)

// ===================================
// FEATURE 5: SKILL PROGRESS TRACKER
// ===================================
router.get(
  '/skill-progress',
  isAuthenticated,
  getSkillProgressPage
)

router.post(
  '/skill-progress/add',
  isAuthenticated,
  addSkill
)

router.post(
  '/skill-progress/:skillId/status',
  isAuthenticated,
  updateSkillStatus
)

router.post(
  '/skill-progress/:skillId/delete',
  isAuthenticated,
  deleteSkill
)



router.post('/roadmap/:analysisId/generate', isAuthenticated, generateRoadmap)

// Profile routes.
router.get('/profile', isAuthenticated, getProfile)

router.post('/profile/update', isAuthenticated, updateProfile)

module.exports = router

// const express = require('express');
// const router = express.Router();
// const bcrypt = require('bcryptjs');
// const User = require('../models/User');
// const { getDashboard, postAnalyze, getHistory, downloadReport } = require('../controllers/analysisController');
// const { isAuthenticated } = require('../middleware/auth');
// const { upload } = require('../middleware/upload');

// // ===== LANDING PAGE =====
// router.get('/', (req, res) => {
//   res.render('index', { title: 'SkillSync' });
// });

// // ===== GET STARTED =====
// router.get('/get-started', (req, res) => {
//   if (req.session && req.session.user) {
//     return res.redirect('/dashboard');
//   }
//   res.redirect('/login');
// });

// // ===== PROTECTED ROUTES =====
// router.get('/dashboard', isAuthenticated, getDashboard);
// router.post('/analyze', isAuthenticated, upload.single('syllabus'), postAnalyze);
// router.get('/history', isAuthenticated, getHistory);
// router.get('/report/:id', isAuthenticated, downloadReport);

// // ===== PROFILE =====
// router.get('/profile', isAuthenticated, (req, res) => {
//   res.render('profile', {
//     title: 'My Profile',
//     user: req.session.user,
//     error: null,
//     success: null
//   });
// });

// router.post('/profile/update', isAuthenticated, async (req, res) => {
//   try {
//     const { name, email, password } = req.body;
//     const userId = req.session.user.id;
//     const user = await User.findById(userId);

//     if (!user) {
//       return res.status(404).render('profile', {
//         title: 'My Profile',
//         error: 'User not found',
//         success: null,
//         user: req.session.user
//       });
//     }

//     // Update name and email
//     if (name) user.name = name.trim();
//     if (email) user.email = email.trim().toLowerCase();

//     // Update password if provided
//     if (password) {
//       if (password.length < 6) {
//         return res.render('profile', {
//           title: 'My Profile',
//           error: 'Password must be at least 6 characters',
//           success: null,
//           user: req.session.user
//         });
//       }
//       const salt = await bcrypt.genSalt(10);
//       user.password = await bcrypt.hash(password, salt);
//     }

//     await user.save();

//     // Update session
//     req.session.user.name = user.name;
//     req.session.user.email = user.email;

//     res.render('profile', {
//       title: 'My Profile',
//       success: 'Profile updated successfully!',
//       error: null,
//       user: req.session.user
//     });
//   } catch (err) {
//     console.error('Profile update error:', err);
//     res.render('profile', {
//       title: 'My Profile',
//       error: 'Failed to update profile. Please try again.',
//       success: null,
//       user: req.session.user
//     });
//   }
// });

// module.exports = router;
