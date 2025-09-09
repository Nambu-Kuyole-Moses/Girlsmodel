const Facility = require('../models/Facility');
const ErrorResponse = require('../utils/errorResponse');
const asyncHandler = require('../middleware/async');
const path = require('path');
const fs = require('fs');
const { promisify } = require('util');
const unlinkAsync = promisify(fs.unlink);

// @desc    Get all facilities
// @route   GET /api/v1/facilities
// @access  Public
exports.getFacilities = asyncHandler(async (req, res, next) => {
  res.status(200).json(res.advancedResults);
});

// @desc    Get single facility
// @route   GET /api/v1/facilities/:id
// @access  Public
exports.getFacility = asyncHandler(async (req, res, next) => {
  const facility = await Facility.findById(req.params.id);

  if (!facility) {
    return next(
      new ErrorResponse(`Facility not found with id of ${req.params.id}`, 404)
    );
  }

  res.status(200).json({ success: true, data: facility });
});

// @desc    Create new facility
// @route   POST /api/v1/facilities
// @access  Private/Admin
exports.createFacility = asyncHandler(async (req, res, next) => {
  // Add user to req.body
  req.body.createdBy = req.user.id;

  const facility = await Facility.create(req.body);

  res.status(201).json({
    success: true,
    data: facility
  });
});

// @desc    Update facility
// @route   PUT /api/v1/facilities/:id
// @access  Private/Admin
exports.updateFacility = asyncHandler(async (req, res, next) => {
  let facility = await Facility.findById(req.params.id);

  if (!facility) {
    return next(
      new ErrorResponse(`Facility not found with id of ${req.params.id}`, 404)
    );
  }

  facility = await Facility.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true
  });

  res.status(200).json({ success: true, data: facility });
});

// @desc    Delete facility
// @route   DELETE /api/v1/facilities/:id
// @access  Private/Admin
exports.deleteFacility = asyncHandler(async (req, res, next) => {
  const facility = await Facility.findById(req.params.id);

  if (!facility) {
    return next(
      new ErrorResponse(`Facility not found with id of ${req.params.id}`, 404)
    );
  }

  // Delete images if they exist
  const deleteImages = [
    ...facility.images,
    facility.featuredImage
  ].filter(Boolean);

  for (const image of deleteImages) {
    const imagePath = path.join(
      __dirname,
      `../public/uploads/facilities/${image}`
    );
    
    if (fs.existsSync(imagePath)) {
      await unlinkAsync(imagePath);
    }
  }

  await facility.remove();

  res.status(200).json({ success: true, data: {} });
});

// @desc    Upload photo for facility
// @route   PUT /api/v1/facilities/:id/photo
// @access  Private/Admin
exports.facilityPhotoUpload = asyncHandler(async (req, res, next) => {
  const facility = await Facility.findById(req.params.id);

  if (!facility) {
    return next(
      new ErrorResponse(`Facility not found with id of ${req.params.id}`, 404)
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
  file.name = `photo_${facility._id}${path.parse(file.name).ext}`;

  // Upload the file
  file.mv(
    `${process.env.FILE_UPLOAD_PATH}/facilities/${file.name}`,
    async err => {
      if (err) {
        console.error(err);
        return next(new ErrorResponse(`Problem with file upload`, 500));
      }

      // Add to images array if not empty, otherwise set as featured image
      const update = facility.images && facility.images.length > 0
        ? { $push: { images: file.name } }
        : { featuredImage: file.name };

      await Facility.findByIdAndUpdate(req.params.id, update);

      res.status(200).json({
        success: true,
        data: file.name
      });
    }
  );
});

// @desc    Set featured image for facility
// @route   PUT /api/v1/facilities/:id/featured-image/:imageName
// @access  Private/Admin
exports.setFeaturedImage = asyncHandler(async (req, res, next) => {
  const facility = await Facility.findById(req.params.id);

  if (!facility) {
    return next(
      new ErrorResponse(`Facility not found with id of ${req.params.id}`, 404)
    );
  }

  // Check if the image exists in the facility's images
  const imageIndex = facility.images.findIndex(
    img => img === req.params.imageName
  );

  if (imageIndex === -1) {
    return next(
      new ErrorResponse(
        `Image ${req.params.imageName} not found in facility images`,
        404
      )
    );
  }

  // Get the current featured image
  const currentFeatured = facility.featuredImage;
  
  // Set the new featured image
  facility.featuredImage = req.params.imageName;
  
  // Remove the image from the images array and add the old featured image to it
  facility.images.splice(imageIndex, 1);
  if (currentFeatured) {
    facility.images.push(currentFeatured);
  }

  await facility.save();

  res.status(200).json({
    success: true,
    data: facility
  });
});

// @desc    Delete facility image
// @route   DELETE /api/v1/facilities/:id/images/:imageName
// @access  Private/Admin
exports.deleteFacilityImage = asyncHandler(async (req, res, next) => {
  const facility = await Facility.findById(req.params.id);

  if (!facility) {
    return next(
      new ErrorResponse(`Facility not found with id of ${req.params.id}`, 404)
    );
  }

  // Check if it's the featured image
  if (facility.featuredImage === req.params.imageName) {
    return next(
      new ErrorResponse('Cannot delete featured image. Set another image as featured first.', 400)
    );
  }

  // Check if the image exists in the facility's images
  const imageIndex = facility.images.findIndex(
    img => img === req.params.imageName
  );

  if (imageIndex === -1) {
    return next(
      new ErrorResponse(
        `Image ${req.params.imageName} not found in facility images`,
        404
      )
    );
  }

  // Remove the image from the array
  facility.images.splice(imageIndex, 1);
  await facility.save();

  // Delete the file from the filesystem
  const imagePath = path.join(
    __dirname,
    `../public/uploads/facilities/${req.params.imageName}`
  );
  
  if (fs.existsSync(imagePath)) {
    await unlinkAsync(imagePath);
  }

  res.status(200).json({
    success: true,
    data: {}
  });
});

// @desc    Search facilities
// @route   GET /api/v1/facilities/search
// @access  Public
exports.searchFacilities = asyncHandler(async (req, res, next) => {
  const { q, category } = req.query;
  
  let query = {};
  
  // Text search
  if (q) {
    query.$text = { $search: q };
  }
  
  // Category filter
  if (category) {
    query.category = category;
  }
  
  // Only active facilities
  query.isActive = true;
  
  const facilities = await Facility.find(query)
    .select('name slug description featuredImage category')
    .sort({ score: { $meta: 'textScore' } });
  
  res.status(200).json({
    success: true,
    count: facilities.length,
    data: facilities
  });
});
