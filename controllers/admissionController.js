const Admission = require('../models/Admission');
const ErrorResponse = require('../utils/errorResponse');
const asyncHandler = require('../middleware/async');
const sendEmail = require('../utils/sendEmail');
const path = require('path');
const fs = require('fs');
const { promisify } = require('util');
const unlinkAsync = promisify(fs.unlink);

// @desc    Get all admission applications
// @route   GET /api/v1/admissions
// @access  Private/Admin
exports.getAdmissions = asyncHandler(async (req, res, next) => {
  res.status(200).json(res.advancedResults);
});

// @desc    Get admission statistics
// @route   GET /api/v1/admissions/stats
// @access  Private/Admin
exports.getAdmissionStats = asyncHandler(async (req, res, next) => {
  const stats = await Admission.getAdmissionStats();
  res.status(200).json({ success: true, data: stats });
});

// @desc    Get single admission application
// @route   GET /api/v1/admissions/:id
// @access  Private/Admin
exports.getAdmission = asyncHandler(async (req, res, next) => {
  const admission = await Admission.findById(req.params.id);

  if (!admission) {
    return next(
      new ErrorResponse(`Admission not found with id of ${req.params.id}`, 404)
    );
  }

  res.status(200).json({ success: true, data: admission });
});

// @desc    Create new admission application
// @route   POST /api/v1/admissions
// @access  Public
exports.createAdmission = asyncHandler(async (req, res, next) => {
  // Add user to req.body if logged in
  if (req.user) {
    req.body.createdBy = req.user.id;
  }

  const admission = await Admission.create(req.body);

  // Send confirmation email
  try {
    await sendEmail({
      email: admission.contact.email,
      subject: 'Admission Application Received',
      template: 'admission-confirmation',
      context: {
        name: `${admission.student.firstName} ${admission.student.lastName}`,
        admissionNumber: admission.admissionNumber,
        contactEmail: process.env.CONTACT_EMAIL || 'admin@kpanadaigirlsmodel.edu.gh'
      }
    });
  } catch (err) {
    console.error('Error sending admission confirmation email:', err);
    // Don't fail the request if email fails
  }

  res.status(201).json({
    success: true,
    data: admission
  });
});

// @desc    Update admission application
// @route   PUT /api/v1/admissions/:id
// @access  Private/Admin
exports.updateAdmission = asyncHandler(async (req, res, next) => {
  let admission = await Admission.findById(req.params.id);

  if (!admission) {
    return next(
      new ErrorResponse(`Admission not found with id of ${req.params.id}`, 404)
    );
  }

  // If updating status, handle notifications
  if (req.body.status && req.body.status !== admission.status) {
    const oldStatus = admission.status;
    const newStatus = req.body.status;
    
    // Send status update email if status changed
    if (oldStatus !== newStatus) {
      try {
        await sendStatusUpdateEmail(admission, newStatus);
      } catch (err) {
        console.error('Error sending status update email:', err);
        // Don't fail the request if email fails
      }
    }
  }

  admission = await Admission.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true
  });

  res.status(200).json({ success: true, data: admission });
});

// @desc    Delete admission application
// @route   DELETE /api/v1/admissions/:id
// @access  Private/Admin
exports.deleteAdmission = asyncHandler(async (req, res, next) => {
  const admission = await Admission.findById(req.params.id);

  if (!admission) {
    return next(
      new ErrorResponse(`Admission not found with id of ${req.params.id}`, 404)
    );
  }

  // Delete associated documents
  const documentFields = [
    admission.documents.birthCertificate,
    admission.documents.previousReportCard,
    admission.documents.recommendationLetter,
    admission.documents.medicalReport,
    admission.documents.passportPhoto
  ].filter(Boolean);

  for (const doc of documentFields) {
    const docPath = path.join(__dirname, `../public/uploads/admissions/${doc}`);
    if (fs.existsSync(docPath)) {
      await unlinkAsync(docPath);
    }
  }

  await admission.remove();

  res.status(200).json({ success: true, data: {} });
});

// @desc    Upload document for admission
// @route   PUT /api/v1/admissions/:id/documents/:field
// @access  Private/Admin
exports.uploadDocument = asyncHandler(async (req, res, next) => {
  const admission = await Admission.findById(req.params.id);
  const field = req.params.field;

  if (!admission) {
    return next(
      new ErrorResponse(`Admission not found with id of ${req.params.id}`, 404)
    );
  }

  // Validate field
  const validFields = [
    'birthCertificate',
    'previousReportCard',
    'recommendationLetter',
    'medicalReport',
    'passportPhoto'
  ];

  if (!validFields.includes(field)) {
    return next(
      new ErrorResponse(
        `Invalid document field. Must be one of: ${validFields.join(', ')}`,
        400
      )
    );
  }

  if (!req.files) {
    return next(new ErrorResponse(`Please upload a file`, 400));
  }

  const file = req.files.file;

  // Check file type
  const fileTypes = /jpeg|jpg|png|pdf|doc|docx/;
  const extname = fileTypes.test(path.extname(file.name).toLowerCase());
  const mimetype = fileTypes.test(file.mimetype);

  if (!extname || !mimetype) {
    return next(
      new ErrorResponse('Please upload a valid document (jpeg, jpg, png, pdf, doc, docx)', 400)
    );
  }

  // Check file size (5MB max)
  const maxSize = 5 * 1024 * 1024; // 5MB
  if (file.size > maxSize) {
    return next(
      new ErrorResponse('File size cannot be more than 5MB', 400)
    );
  }

  // Delete old file if exists
  const oldFile = admission.documents[field];
  if (oldFile) {
    const oldPath = path.join(
      __dirname,
      `../public/uploads/admissions/${oldFile}`
    );
    
    if (fs.existsSync(oldPath)) {
      await unlinkAsync(oldPath);
    }
  }

  // Create custom filename
  const fileName = `doc_${admission._id}_${field}${path.parse(file.name).ext}`;
  const uploadPath = `${process.env.FILE_UPLOAD_PATH}/admissions/${fileName}`;

  // Upload the file
  await file.mv(uploadPath);

  // Update admission with new file
  admission.documents[field] = fileName;
  await admission.save();

  res.status(200).json({
    success: true,
    data: fileName
  });
});

// @desc    Download document
// @route   GET /api/v1/admissions/:id/documents/:field
// @access  Private/Admin
exports.downloadDocument = asyncHandler(async (req, res, next) => {
  const admission = await Admission.findById(req.params.id);
  const field = req.params.field;

  if (!admission) {
    return next(
      new ErrorResponse(`Admission not found with id of ${req.params.id}`, 404)
    );
  }

  const fileName = admission.documents[field];
  if (!fileName) {
    return next(
      new ErrorResponse(`No ${field} document found for this admission`, 404)
    );
  }

  const filePath = path.join(
    __dirname,
    `../public/uploads/admissions/${fileName}`
  );

  if (!fs.existsSync(filePath)) {
    return next(
      new ErrorResponse('File not found', 404)
    );
  }

  res.download(filePath);
});

// Helper function to send status update email
async function sendStatusUpdateEmail(admission, newStatus) {
  const statusMessages = {
    under_review: 'is currently under review',
    accepted: 'has been accepted',
    rejected: 'has been rejected',
    waitlisted: 'has been waitlisted'
  };

  const message = statusMessages[newStatus] || 'status has been updated';

  await sendEmail({
    email: admission.contact.email,
    subject: `Admission Application ${newStatus.replace('_', ' ').toUpperCase()}`,
    template: 'admission-status-update',
    context: {
      name: `${admission.student.firstName} ${admission.student.lastName}`,
      admissionNumber: admission.admissionNumber,
      status: newStatus.replace('_', ' '),
      message: `Your admission application ${message}.`,
      contactEmail: process.env.CONTACT_EMAIL || 'admin@kpanadaigirlsmodel.edu.gh'
    }
  });
}
