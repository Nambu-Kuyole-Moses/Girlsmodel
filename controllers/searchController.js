const { searchAll, searchModel } = require('../utils/search');
const Blog = require('../models/Blog');
const Facility = require('../models/Facility');
const User = require('../models/User');
const ErrorResponse = require('../utils/errorResponse');
const asyncHandler = require('../middleware/async');

// @desc    Search across all models
// @route   GET /api/v1/search
// @access  Public
const globalSearch = asyncHandler(async (req, res, next) => {
  const { q: query } = req.query;

  if (!query) {
    return next(new ErrorResponse('Please provide a search query', 400));
  }

  const results = await searchAll(query, req.user?.id);
  
  res.status(200).json({
    success: true,
    data: results.data,
    count: results.count,
  });
});

// @desc    Search blogs
// @route   GET /api/v1/search/blogs
// @access  Public
const searchBlogs = asyncHandler(async (req, res, next) => {
  const { q: query, page = 1, limit = 10, sort = '-createdAt' } = req.query;

  if (!query) {
    return next(new ErrorResponse('Please provide a search query', 400));
  }

  const results = await searchModel(
    Blog,
    query,
    {
      searchFields: ['title', 'content', 'excerpt', 'tags'],
      filters: { status: 'published' },
      select: 'title slug excerpt featuredImage publishedAt author tags',
      page: parseInt(page, 10),
      limit: parseInt(limit, 10),
      sort,
      populate: 'author',
    }
  );

  res.status(200).json({
    success: true,
    count: results.count,
    pagination: results.pagination,
    data: results.data,
  });
});

// @desc    Search facilities
// @route   GET /api/v1/search/facilities
// @access  Public
const searchFacilities = asyncHandler(async (req, res, next) => {
  const { q: query, page = 1, limit = 10, sort = '-createdAt' } = req.query;

  if (!query) {
    return next(new ErrorResponse('Please provide a search query', 400));
  }

  const results = await searchModel(
    Facility,
    query,
    {
      searchFields: ['name', 'description', 'address.city', 'address.country', 'tags'],
      filters: { isActive: true },
      select: 'name slug description images address tags',
      page: parseInt(page, 10),
      limit: parseInt(limit, 10),
      sort,
    }
  );

  res.status(200).json({
    success: true,
    count: results.count,
    pagination: results.pagination,
    data: results.data,
  });
});

// @desc    Search users (admin only)
// @route   GET /api/v1/search/users
// @access  Private/Admin
const searchUsers = asyncHandler(async (req, res, next) => {
  const { q: query, page = 1, limit = 10, sort = '-createdAt' } = req.query;

  if (!query) {
    return next(new ErrorResponse('Please provide a search query', 400));
  }

  const results = await searchModel(
    User,
    query,
    {
      searchFields: ['name', 'email', 'profile.role'],
      select: 'name email role profile isActive',
      page: parseInt(page, 10),
      limit: parseInt(limit, 10),
      sort,
    }
  );

  res.status(200).json({
    success: true,
    count: results.count,
    pagination: results.pagination,
    data: results.data,
  });
});

module.exports = {
  globalSearch,
  searchBlogs,
  searchFacilities,
  searchUsers,
};
