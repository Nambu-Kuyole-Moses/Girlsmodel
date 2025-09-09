const express = require('express');
const router = express.Router();

// Import route files
const authRoutes = require('./auth');
const userRoutes = require('./users');
const blogRoutes = require('./blogs');
const facilityRoutes = require('./facilities');
const admissionRoutes = require('./admissions');
const contactRoutes = require('./contacts');

// Mount routers
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/blogs', blogRoutes);
router.use('/facilities', facilityRoutes);
router.use('/admissions', admissionRoutes);
router.use('/contacts', contactRoutes);

module.exports = router;
