const express = require('express');
const router = express.Router();
const {
  globalSearch,
  searchBlogs,
  searchFacilities,
  searchUsers,
} = require('../controllers/searchController');
const { protect, authorize } = require('../middleware/auth');

// Public routes
router.get('/', globalSearch);
router.get('/blogs', searchBlogs);
router.get('/facilities', searchFacilities);

// Protected routes (admin only)
router.use(protect);
router.get('/users', authorize('admin'), searchUsers);

module.exports = router;
