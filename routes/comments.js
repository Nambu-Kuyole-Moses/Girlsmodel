const express = require('express');
const router = express.Router({ mergeParams: true });
const {
  getComments,
  getComment,
  addComment,
  updateComment,
  deleteComment,
  likeComment,
  unlikeComment
} = require('../controllers/commentController');
const { protect, authorize } = require('../middleware/auth');

// Public routes
router
  .route('/')
  .get(getComments);

// Protected routes (require authentication)
router.use(protect);

router
  .route('/')
  .post(addComment);

router
  .route('/:id')
  .get(getComment)
  .put(updateComment)
  .delete(deleteComment);

router
  .route('/:id/like')
  .put(likeComment);

router
  .route('/:id/unlike')
  .put(unlikeComment);

module.exports = router;
