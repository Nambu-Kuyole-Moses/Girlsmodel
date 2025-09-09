const express = require('express');
const router = express.Router({ mergeParams: true });
const {
  getBlogs,
  getBlog,
  createBlog,
  updateBlog,
  deleteBlog,
  blogPhotoUpload,
  getBlogComments,
  addComment,
  toggleLikeBlog,
  getRelatedBlogs
} = require('../controllers/blogController');
const { protect, authorize } = require('../middleware/auth');

// Include other resource routers
const commentRouter = require('./comments');

// Re-route into other resource routers
router.use('/:blogId/comments', commentRouter);

// Public routes
router.get('/', getBlogs);
router.get('/:id', getBlog);
router.get('/:id/related', getRelatedBlogs);

// Protected routes (require authentication)
router.use(protect);

// Routes for authenticated users
router.post('/:id/comments', addComment);
router.put('/:id/like', toggleLikeBlog);

// Routes for content creators and admins
router.use(authorize('author', 'admin'));

router
  .route('/')
  .post(createBlog);

router
  .route('/:id')
  .put(updateBlog)
  .delete(deleteBlog);

router
  .route('/:id/photo')
  .put(blogPhotoUpload);

module.exports = router;
