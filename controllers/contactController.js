const Contact = require('../models/Contact');
const ErrorResponse = require('../utils/errorResponse');
const asyncHandler = require('../middleware/async');
const sendEmail = require('../utils/sendEmail');

// @desc    Get all contact messages
// @route   GET /api/v1/contacts
// @access  Private/Admin
exports.getContacts = asyncHandler(async (req, res, next) => {
  res.status(200).json(res.advancedResults);
});

// @desc    Get contact statistics
// @route   GET /api/v1/contacts/stats
// @access  Private/Admin
exports.getContactStats = asyncHandler(async (req, res, next) => {
  const stats = await Contact.getContactStats();
  res.status(200).json({ success: true, data: stats });
});

// @desc    Get single contact message
// @route   GET /api/v1/contacts/:id
// @access  Private/Admin
exports.getContact = asyncHandler(async (req, res, next) => {
  const contact = await Contact.findById(req.params.id);

  if (!contact) {
    return next(
      new ErrorResponse(`Contact message not found with id of ${req.params.id}`, 404)
    );
  }

  // Mark as in progress if it's a new message
  if (contact.status === 'new') {
    contact.status = 'in_progress';
    contact.assignedTo = req.user.id;
    await contact.save();
  }

  res.status(200).json({ success: true, data: contact });
});

// @desc    Create new contact message
// @route   POST /api/v1/contacts
// @access  Public
exports.createContact = asyncHandler(async (req, res, next) => {
  // Add metadata
  if (req.ip) {
    req.body.metadata = {
      ...req.body.metadata,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      referrer: req.headers.referer || req.headers.referrer,
      pageUrl: req.headers.origin
    };
  }

  const contact = await Contact.create(req.body);

  // Send confirmation email to the sender
  try {
    await sendEmail({
      email: contact.email,
      subject: 'Message Received - Kpandai Girls Model School',
      template: 'contact-confirmation',
      context: {
        name: contact.name,
        subject: contact.subject,
        message: contact.message,
        contactEmail: process.env.CONTACT_EMAIL || 'info@kpanadaigirlsmodel.edu.gh',
        schoolName: 'Kpandai Girls Model School'
      }
    });
  } catch (err) {
    console.error('Error sending contact confirmation email:', err);
    // Don't fail the request if email fails
  }

  // Notify admin about new contact
  try {
    await sendEmail({
      email: process.env.ADMIN_EMAIL || 'admin@kpanadaigirlsmodel.edu.gh',
      subject: `New Contact Message: ${contact.subject}`,
      template: 'contact-notification-admin',
      context: {
        name: contact.name,
        email: contact.email,
        phone: contact.phone || 'Not provided',
        subject: contact.subject,
        message: contact.message,
        adminUrl: `${req.protocol}://${req.get('host')}/admin/contacts/${contact._id}`
      }
    });
  } catch (err) {
    console.error('Error sending admin notification email:', err);
    // Don't fail the request if email fails
  }

  res.status(201).json({
    success: true,
    data: contact
  });
});

// @desc    Update contact message
// @route   PUT /api/v1/contacts/:id
// @access  Private/Admin
exports.updateContact = asyncHandler(async (req, res, next) => {
  let contact = await Contact.findById(req.params.id);

  if (!contact) {
    return next(
      new ErrorResponse(`Contact message not found with id of ${req.params.id}`, 404)
    );
  }

  // If adding a response, send it via email
  if (req.body.response && req.body.response.message) {
    req.body.response.respondedBy = req.user.id;
    req.body.response.respondedAt = Date.now();
    req.body.status = 'resolved';

    try {
      await sendEmail({
        email: contact.email,
        subject: `Re: ${contact.subject}`,
        template: 'contact-response',
        context: {
          name: contact.name,
          originalMessage: contact.message,
          response: req.body.response.message,
          respondent: req.user.name,
          contactEmail: process.env.CONTACT_EMAIL || 'info@kpanadaigirlsmodel.edu.gh',
          schoolName: 'Kpandai Girls Model School'
        }
      });
    } catch (err) {
      console.error('Error sending response email:', err);
      return next(new ErrorResponse('Email could not be sent', 500));
    }
  }

  contact = await Contact.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true
  });

  res.status(200).json({ success: true, data: contact });
});

// @desc    Delete contact message
// @route   DELETE /api/v1/contacts/:id
// @access  Private/Admin
exports.deleteContact = asyncHandler(async (req, res, next) => {
  const contact = await Contact.findById(req.params.id);

  if (!contact) {
    return next(
      new ErrorResponse(`Contact message not found with id of ${req.params.id}`, 404)
    );
  }

  await contact.remove();

  res.status(200).json({ success: true, data: {} });
});

// @desc    Get messages by status
// @route   GET /api/v1/contacts/status/:status
// @access  Private/Admin
exports.getContactsByStatus = asyncHandler(async (req, res, next) => {
  const { status } = req.params;
  const validStatuses = ['new', 'in_progress', 'resolved', 'spam'];
  
  if (!validStatuses.includes(status)) {
    return next(
      new ErrorResponse(`Invalid status. Must be one of: ${validStatuses.join(', ')}`, 400)
    );
  }

  const query = { status };
  
  // If user is not an admin, only show their assigned messages
  if (req.user.role !== 'admin') {
    query.assignedTo = req.user.id;
  }

  const contacts = await Contact.find(query)
    .sort('-createdAt')
    .populate('assignedTo', 'name email');

  res.status(200).json({
    success: true,
    count: contacts.length,
    data: contacts
  });
});

// @desc    Assign contact to user
// @route   PUT /api/v1/contacts/:id/assign
// @access  Private/Admin
exports.assignContact = asyncHandler(async (req, res, next) => {
  const contact = await Contact.findById(req.params.id);

  if (!contact) {
    return next(
      new ErrorResponse(`Contact message not found with id of ${req.params.id}`, 404)
    );
  }

  // Update status and assigned user
  contact.status = 'in_progress';
  contact.assignedTo = req.body.userId || req.user.id;
  
  await contact.save();

  res.status(200).json({ success: true, data: contact });
});

// @desc    Search contact messages
// @route   GET /api/v1/contacts/search
// @access  Private/Admin
exports.searchContacts = asyncHandler(async (req, res, next) => {
  const { q, status, startDate, endDate } = req.query;
  
  let query = {};
  
  // Text search
  if (q) {
    query.$text = { $search: q };
  }
  
  // Status filter
  if (status) {
    query.status = status;
  }
  
  // Date range filter
  if (startDate || endDate) {
    query.createdAt = {};
    if (startDate) query.createdAt.$gte = new Date(startDate);
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999); // End of the day
      query.createdAt.$lte = end;
    }
  }
  
  const contacts = await Contact.find(query)
    .sort({ createdAt: -1 })
    .populate('assignedTo', 'name email');
  
  res.status(200).json({
    success: true,
    count: contacts.length,
    data: contacts
  });
});
