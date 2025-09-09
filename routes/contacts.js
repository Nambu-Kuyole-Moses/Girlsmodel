const express = require('express');
const router = express.Router();
const {
  getContacts,
  getContact,
  createContact,
  updateContact,
  deleteContact,
  getContactsByStatus,
  assignContact,
  searchContacts,
  getContactStats
} = require('../controllers/contactController');
const { protect, authorize } = require('../middleware/auth');

// Public route
router
  .route('/')
  .post(createContact);

// Protected routes (require authentication)
router.use(protect);

// Routes for regular users (their own contacts)
router
  .route('/my-contacts')
  .get(getContacts);

// Admin routes
router.use(authorize('admin', 'support'));

router
  .route('/')
  .get(getContacts);

router
  .route('/stats')
  .get(getContactStats);

router
  .route('/status/:status')
  .get(getContactsByStatus);

router
  .route('/search')
  .get(searchContacts);

router
  .route('/:id/assign')
  .put(assignContact);

router
  .route('/:id')
  .get(getContact)
  .put(updateContact)
  .delete(deleteContact);

module.exports = router;
