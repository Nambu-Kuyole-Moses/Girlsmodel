const express = require('express');
const router = express.Router();
const {
  getAdmissions,
  getAdmission,
  createAdmission,
  updateAdmission,
  deleteAdmission,
  uploadDocument,
  downloadDocument,
  getAdmissionStats
} = require('../controllers/admissionController');
const { protect, authorize } = require('../middleware/auth');

// Public routes
router
  .route('/')
  .post(createAdmission);

// Protected routes (require authentication)
router.use(protect);

// Routes for regular users (their own applications)
router
  .route('/my-applications')
  .get(getAdmissions);

// Admin routes
router.use(authorize('admin', 'admission'));

router
  .route('/')
  .get(getAdmissions);

router
  .route('/stats')
  .get(getAdmissionStats);

router
  .route('/:id')
  .get(getAdmission)
  .put(updateAdmission)
  .delete(deleteAdmission);

router
  .route('/:id/documents/:field')
  .put(uploadDocument)
  .get(downloadDocument);

module.exports = router;
