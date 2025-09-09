const Blog = require('../models/Blog');
const Comment = require('../models/Comment');
const ErrorResponse = require('../utils/errorResponse');
const asyncHandler = require('../middleware/async');
const path = require('path');
const fs = require('fs');
const { promisify } = require('util');
const unlinkAsync = promisify(fs.unlink);

// @desc    Get all blog posts
// @route   GET /api/v1/blogs
// @access  Public
exports.getBlogs = asyncHandler(async (req, res, next) => {
  res.status(200).json(res.advancedResults);
});

// @desc    Get single blog post
// @route   GET /api/v1/blogs/:id
// @access  Public
exports.getBlog = asyncHandler(async (req, res, next) => {
  const blog = await Blog.findById(req.params.id)
    .populate({
      path: 'author',
      select: 'name avatar'
    })
    .populate({
      path: 'comments',
      match: { status: 'approved' },
      populate: {
        path: 'user',
        select: 'name avatar'
      }
    });

  if (!blog) {
    return next(
      new ErrorResponse(`Blog not found with id of ${req.params.id}`, 404)
    );
  }

  // Increment view count
  blog.viewCount += 1;
  await blog.save();

  res.status(200).json({ success: true, data: blog });
});

// @desc    Create new blog post
// @route   POST /api/v1/blogs
// @access  Private/Admin/Author
exports.createBlog = asyncHandler(async (req, res, next) => {
  // Add user to req.body
  req.body.author = req.user.id;

  const blog = await Blog.create(req.body);

  res.status(201).json({
    success: true,
    data: blog
  });
});

// @desc    Update blog post
// @route   PUT /api/v1/blogs/:id
// @access  Private/Admin/Author
exports.updateBlog = asyncHandler(async (req, res, next) => {
  let blog = await Blog.findById(req.params.id);

  if (!blog) {
    return next(
      new ErrorResponse(`Blog not found with id of ${req.params.id}`, 404)
    );
  }

  // Make sure user is blog owner or admin
  if (blog.author.toString() !== req.user.id && req.user.role !== 'admin') {
    return next(
      new ErrorResponse(
        `User ${req.user.id} is not authorized to update this blog`,
        401
      )
    );
  }

  blog = await Blog.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true
  });

  res.status(200).json({ success: true, data: blog });
});

// @desc    Delete blog post
// @route   DELETE /api/v1/blogs/:id
// @access  Private/Admin/Author
exports.deleteBlog = asyncHandler(async (req, res, next) => {
  const blog = await Blog.findById(req.params.id);

  if (!blog) {
    return next(
      new ErrorResponse(`Blog not found with id of ${req.params.id}`, 404)
    );
  }

  // Make sure user is blog owner or admin
  if (blog.author.toString() !== req.user.id && req.user.role !== 'admin') {
    return next(
      new ErrorResponse(
        `User ${req.user.id} is not authorized to delete this blog`,
        401
      )
    );
  }

  // Delete featured image if exists
  if (blog.featuredImage && blog.featuredImage !== 'no-photo.jpg') {
    const imagePath = path.join(
      __dirname,
      `../public/uploads/blogs/${blog.featuredImage}`
    );
    
    if (fs.existsSync(imagePath)) {
      await unlinkAsync(imagePath);
    }
  }

  await blog.remove();

  res.status(200).json({ success: true, data: {} });
});

// @desc    Upload photo for blog
// @route   PUT /api/v1/blogs/:id/photo
// @access  Private/Admin/Author
exports.blogPhotoUpload = asyncHandler(async (req, res, next) => {
  const blog = await Blog.findById(req.params.id);

  if (!blog) {
    return next(
      new ErrorResponse(`Blog not found with id of ${req.params.id}`, 404)
    );
  }

  // Make sure user is blog owner or admin
  if (blog.author.toString() !== req.user.id && req.user.role !== 'admin') {
    return next(
      new ErrorResponse(
        `User ${req.user.id} is not authorized to update this blog`,
        401
      )
    );
  }

  if (!req.files) {
    return next(new ErrorResponse(`Please upload a file`, 400));
  }

  const file = req.files.file;

  // Make sure the image is a photo
  if (!file.mimetype.startsWith('image')) {
    return next(new ErrorResponse(`Please upload an image file`, 400));
  }

  // Check filesize
  const maxSize = process.env.MAX_FILE_UPLOAD || 1048576; // 1MB
  if (file.size > maxSize) {
    return next(
      new ErrorResponse(
        `Please upload an image less than ${process.env.MAX_FILE_UPLOAD}`,
        400
      )
    );
  }

  // Create custom filename
  file.name = `photo_${blog._id}${path.parse(file.name).ext}`;

  // Delete old photo if exists
  if (blog.featuredImage && blog.featuredImage !== 'no-photo.jpg') {
    const oldImagePath = path.join(
      __dirname,
      `../public/uploads/blogs/${blog.featuredImage}`
    );
    
    if (fs.existsSync(oldImagePath)) {
      await unlinkAsync(oldImagePath);
    }
  }

  file.mv(
    `${process.env.FILE_UPLOAD_PATH}/blogs/${file.name}`,
    async err => {
      if (err) {
        console.error(err);
        return next(new ErrorResponse(`Problem with file upload`, 500));
      }

      await Blog.findByIdAndUpdate(req.params.id, {
        featuredImage: file.name
      });

      res.status(200).json({
        success: true,
        data: file.name
      });
    }
  );
});

// @desc    Get comments for a blog post
// @route   GET /api/v1/blogs/:blogId/comments
// @access  Public
exports.getBlogComments = asyncHandler(async (req, res, next) => {
  if (!req.params.blogId) {
    return next(new ErrorResponse(`Please provide a blog ID`, 400));
  }

  const comments = await Comment.find({
    blog: req.params.blogId,
    status: 'approved',
    parentComment: null // Only top-level comments
  })
    .populate({
      path: 'user',
      select: 'name avatar'
    })
    .sort('-createdAt');

  res.status(200).json({
    success: true,
    count: comments.length,
    data: comments
  });
});

// @desc    Add comment to blog post
// @route   POST /api/v1/blogs/:blogId/comments
// @access  Private
exports.addComment = asyncHandler(async (req, res, next) => {
  req.body.blog = req.params.blogId;
  req.body.user = req.user.id;

  const blog = await Blog.findById(req.params.blogId);

  if (!blog) {
    return next(
      new ErrorResponse(`No blog with the id of ${req.params.blogId}`, 404)
    );
  }

  const comment = await Comment.create(req.body);

  // Populate user data
  await comment.populate({
    path: 'user',
    select: 'name avatar'
  });

  res.status(201).json({
    success: true,
    data: comment
  });
});

// @desc    Toggle like on a blog post
// @route   PUT /api/v1/blogs/:id/like
// @access  Private
exports.toggleLikeBlog = asyncHandler(async (req, res, next) => {
  const blog = await Blog.findById(req.params.id);

  if (!blog) {
    return next(
      new ErrorResponse(`Blog not found with id of ${req.params.id}`, 404)
    );
  }

  // Check if the user has already liked the blog
  const hasLiked = blog.likes.includes(req.user.id);
  let message = '';

  if (hasLiked) {
    // Unlike
    blog.likes = blog.likes.filter(
      userId => userId.toString() !== req.user.id
    );
    message = 'Blog unliked successfully';
  } else {
    // Like
    blog.likes.push(req.user.id);
    message = 'Blog liked successfully';
  }

  await blog.save();

  res.status(200).json({
    success: true,
    message,
    data: { likes: blog.likes.length, hasLiked: !hasLiked }
  });
});

// @desc    Get related blog posts
// @route   GET /api/v1/blogs/:id/related
// @access  Public
exports.getRelatedBlogs = asyncHandler(async (req, res, next) => {
  const blog = await Blog.findById(req.params.id);

  if (!blog) {
    return next(
      new ErrorResponse(`Blog not found with id of ${req.params.id}`, 404)
    );
  }

  const relatedBlogs = await Blog.find({
    _id: { $ne: blog._id },
    $or: [
      { categories: { $in: blog.categories } },
      { tags: { $in: blog.tags } }
    ]
  })
    .select('title slug excerpt featuredImage viewCount createdAt')
    .limit(3)
    .sort('-viewCount -createdAt');

  res.status(200).json({
    success: true,
    count: relatedBlogs.length,
    data: relatedBlogs
  });
});
