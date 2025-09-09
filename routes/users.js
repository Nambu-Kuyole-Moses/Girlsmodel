const express = require('express');
const router = express.Router();
const {
  getUsers,
  getUser,
  createUser,
  updateUser,
  deleteUser,
  getMe,
  updateDetails,
  updatePassword,
  uploadPhoto,
  forgotPassword,
  resetPassword,
  verifyEmail,
  resendVerification
} = require('../controllers/userController');
const { protect, authorize } = require('../middleware/auth');

// Include other resource routers
const blogRouter = require('./blogs');

// Re-route into other resource routers
router.use('/:userId/blogs', blogRouter);

// Public routes
router.post('/forgotpassword', forgotPassword);
router.put('/resetpassword/:resettoken', resetPassword);
router.get('/verifyemail/:verificationtoken', verifyEmail);

// Protected routes (require authentication)
router.use(protect);

router.get('/me', getMe);
router.put('/updatedetails', updateDetails);
router.put('/updatepassword', updatePassword);
router.put('/photo', uploadPhoto);
router.post('/resendverification', resendVerification);

// Admin routes
router.use(authorize('admin'));

router
  .route('/')
  .get(getUsers)
  .post(createUser);

router
  .route('/:id')
  .get(getUser)
  .put(updateUser)
  .delete(deleteUser);

module.exports = router;
