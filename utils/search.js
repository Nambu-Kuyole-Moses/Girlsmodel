const Blog = require('../models/Blog');
const Facility = require('../models/Facility');
const User = require('../models/User');
const ErrorResponse = require('./errorResponse');

// Search across all models
const searchAll = async (query, userId = null) => {
  try {
    const searchQuery = {
      $or: [
        { title: { $regex: query, $options: 'i' } },
        { description: { $regex: query, $options: 'i' } },
        { content: { $regex: query, $options: 'i' } },
        { name: { $regex: query, $options: 'i' } },
        { email: { $regex: query, $options: 'i' } },
      ],
    };

    // Add user-specific filtering if userId is provided
    if (userId) {
      searchQuery.user = userId;
    }

    const [blogs, facilities, users] = await Promise.all([
      // Search blogs
      Blog.find({
        $or: [
          { title: { $regex: query, $options: 'i' } },
          { content: { $regex: query, $options: 'i' } },
          { description: { $regex: query, $options: 'i' } },
          { tags: { $in: [new RegExp(query, 'i')] } },
        ],
        status: 'published',
      })
        .select('title slug excerpt featuredImage publishedAt')
        .limit(5),

      // Search facilities
      Facility.find({
        $or: [
          { name: { $regex: query, $options: 'i' } },
          { description: { $regex: query, $options: 'i' } },
          { 'address.city': { $regex: query, $options: 'i' } },
          { 'address.country': { $regex: query, $options: 'i' } },
          { tags: { $in: [new RegExp(query, 'i')] } },
        ],
        isActive: true,
      })
        .select('name slug description images address')
        .limit(5),

      // Search users (only for admins)
      User.find({
        $or: [
          { name: { $regex: query, $options: 'i' } },
          { email: { $regex: query, $options: 'i' } },
          { 'profile.role': { $regex: query, $options: 'i' } },
        ],
        isActive: true,
      })
        .select('name email role profile')
        .limit(5),
    ]);

    return {
      success: true,
      count: blogs.length + facilities.length + users.length,
      data: {
        blogs,
        facilities,
        users,
      },
    };
  } catch (error) {
    console.error('Search error:', error);
    throw new ErrorResponse('Error performing search', 500);
  }
};

// Search within a specific model
const searchModel = async (model, query, options = {}) => {
  try {
    const {
      searchFields = ['title', 'name', 'description', 'content'],
      filters = {},
      select = '',
      limit = 10,
      page = 1,
      sort = '-createdAt',
      populate = '',
    } = options;

    // Build search query
    const searchQuery = {
      $or: searchFields.map((field) => ({
        [field]: { $regex: query, $options: 'i' },
      })),
      ...filters,
    };

    // Execute query with pagination
    const results = await model
      .find(searchQuery)
      .select(select)
      .skip((page - 1) * limit)
      .limit(limit)
      .sort(sort)
      .populate(populate);

    const total = await model.countDocuments(searchQuery);

    return {
      success: true,
      count: results.length,
      pagination: {
        total,
        page: Number(page),
        pages: Math.ceil(total / limit),
        limit: Number(limit),
      },
      data: results,
    };
  } catch (error) {
    console.error(`Error searching ${model.modelName}:`, error);
    throw new ErrorResponse(`Error searching ${model.modelName}`, 500);
  }
};

module.exports = {
  searchAll,
  searchModel,
};
