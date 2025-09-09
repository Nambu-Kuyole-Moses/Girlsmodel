const express = require('express');
const router = express.Router();
const {
  getFacilities,
  getFacility,
  createFacility,
  updateFacility,
  deleteFacility,
  facilityPhotoUpload,
  setFeaturedImage,
  deleteFacilityImage,
  searchFacilities
} = require('../controllers/facilityController');
const { protect, authorize } = require('../middleware/auth');

// Public routes
router.get('/', getFacilities);
router.get('/:id', getFacility);
router.get('/search', searchFacilities);

// Protected routes (require authentication and admin role)
router.use(protect);
router.use(authorize('admin'));

router
  .route('/')
  .post(createFacility);

router
  .route('/:id')
  .put(updateFacility)
  .delete(deleteFacility);

// Photo upload routes
router
  .route('/:id/photo')
  .put(facilityPhotoUpload);

router
  .route('/:id/featured-image/:imageName')
  .put(setFeaturedImage);

router
  .route('/:id/images/:imageName')
  .delete(deleteFacilityImage);

module.exports = router;
